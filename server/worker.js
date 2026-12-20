const corsHeaders = (origin, allowed) => ({
  "Access-Control-Allow-Origin": allowed === "*" ? "*" : (origin === allowed ? origin : "null"),
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});

function json(data, status=200, headers={}) {
  return new Response(JSON.stringify(data), {status, headers:{"Content-Type":"application/json; charset=utf-8", ...headers}});
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGIN || "";
    const cors = corsHeaders(origin, allowed);
    if (!allowed) return json({error:"ALLOWED_ORIGIN is not configured"},503);
    if (request.method === "OPTIONS") return new Response(null, {status:204, headers:cors});
    const url = new URL(request.url);
    if (url.pathname !== "/api/tts") return json({error:"Not found"},404,cors);
    if (request.method !== "POST") return json({error:"Method not allowed"},405,cors);
    if (allowed && origin !== allowed) return json({error:"Origin not allowed"},403,cors);
    let body;
    try { body = await request.json(); } catch { return json({error:"Invalid JSON"},400,cors); }
    if (!["deepgram","elevenlabs"].includes(body.provider)) return json({error:"Unsupported speech provider"},400,cors);
    const provider = body.provider;
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const voice = typeof body.voice === "string" ? body.voice.trim() : "";
    if (!text || text.length > 5000) return json({error:"Text must contain between 1 and 5000 characters"},400,cors);
    if (!voice || voice.length > 120) return json({error:"A valid voice ID is required"},400,cors);

    let upstream, headers, payload, audioType = "audio/mpeg";
    if (provider === "deepgram") {
      if (!env.DEEPGRAM_API_KEY) return json({error:"The server has no DEEPGRAM_API_KEY configured"},503,cors);
      const allowedVoices = new Set(["aura-2-thalia-en","aura-2-andromeda-en","aura-2-arcas-en","aura-2-asteria-en","aura-2-luna-en","aura-2-nestor-es","aura-2-alvaro-es","aura-2-agustina-es"]);
      if (!allowedVoices.has(voice)) return json({error:"Voice not allowed. Choose a supported Nucna voice."},400,cors);
      upstream = "https://api.deepgram.com/v1/speak?model=" + encodeURIComponent(voice) + "&encoding=mp3";
      headers = {"Authorization":"Token " + env.DEEPGRAM_API_KEY, "Content-Type":"application/json"};
      payload = JSON.stringify({text});
    } else {
      if (!env.ELEVENLABS_API_KEY) return json({error:"The server has no ELEVENLABS_API_KEY configured"},503,cors);
      upstream = "https://api.elevenlabs.io/v1/text-to-speech/" + encodeURIComponent(voice) + "?output_format=mp3_44100_128";
      headers = {"xi-api-key":env.ELEVENLABS_API_KEY,"Content-Type":"application/json","Accept":"audio/mpeg"};
      payload = JSON.stringify({text,model_id:"eleven_multilingual_v2",voice_settings:{stability:.48,similarity_boost:.78,style:.25,use_speaker_boost:true}});
    }
    try {
      const response = await fetch(upstream,{method:"POST",headers,body:payload});
      if (!response.ok) {
        const detail = (await response.text()).slice(0,500);
        return json({error:provider+" TTS failed ("+response.status+")",detail},response.status,cors);
      }
      return new Response(response.body,{status:200,headers:{
        ...cors,"Content-Type":response.headers.get("Content-Type")||audioType,
        "Cache-Control":"no-store"
      }});
    } catch (error) {
      return json({error:"TTS provider connection failed",detail:String(error).slice(0,240)},502,cors);
    }
  }
};
