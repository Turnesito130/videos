const corsHeaders = (origin, allowed) => ({
  "Access-Control-Allow-Origin": origin === allowed ? origin : "null",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});

function json(data, status=200, headers={}) {
  return new Response(JSON.stringify(data), {status, headers:{"Content-Type":"application/json; charset=utf-8", ...headers}});
}

function safeError(provider, response, cors) {
  return response.text().then(detail => json({error:provider+" request failed ("+response.status+")",detail:detail.slice(0,500)},response.status,cors));
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGIN || "";
    if (!allowed) return json({error:"ALLOWED_ORIGIN is not configured"},503);
    const cors = corsHeaders(origin, allowed);
    if (request.method === "OPTIONS") return new Response(null, {status:204, headers:cors});
    if (origin !== allowed) return json({error:"Origin not allowed"},403,cors);
    const url = new URL(request.url);

    if (url.pathname === "/api/tts") {
      if (request.method !== "POST") return json({error:"Method not allowed"},405,cors);
      let body;
      try { body = await request.json(); } catch { return json({error:"Invalid JSON"},400,cors); }
      if (!["deepgram","elevenlabs"].includes(body.provider)) return json({error:"Unsupported speech provider"},400,cors);
      const provider = body.provider;
      const text = typeof body.text === "string" ? body.text.trim() : "";
      const voice = typeof body.voice === "string" ? body.voice.trim() : "";
      if (!text || text.length > 5000) return json({error:"Text must contain between 1 and 5000 characters"},400,cors);
      if (!voice || voice.length > 120) return json({error:"A valid voice ID is required"},400,cors);
      let upstream, headers, payload;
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
        if (!response.ok) return await safeError(provider,response,cors);
        return new Response(response.body,{status:200,headers:{...cors,"Content-Type":response.headers.get("Content-Type")||"audio/mpeg","Cache-Control":"no-store"}});
      } catch (error) {
        return json({error:"TTS provider connection failed",detail:String(error).slice(0,240)},502,cors);
      }
    }

    if (url.pathname === "/api/video") {
      if (request.method !== "POST") return json({error:"Method not allowed"},405,cors);
      if (!env.MINIMAX_API_KEY) return json({error:"The server has no MINIMAX_API_KEY configured"},503,cors);
      let body;
      try { body = await request.json(); } catch { return json({error:"Invalid JSON"},400,cors); }
      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      const model = typeof body.model === "string" ? body.model : "MiniMax-H3";
      const duration = Number(body.duration ?? 5);
      const ratio = typeof body.ratio === "string" ? body.ratio : "16:9";
      const resolution = typeof body.resolution === "string" ? body.resolution : "768P";
      const generateAudio = body.generate_audio !== false;
      const models = new Set(["MiniMax-H3","MiniMax-H3-Highspeed","MiniMax-H3-Lite","MiniMax-H3-Max","MiniMax-H3-Max-Turbo","MiniMax-H3-MG","MiniMax-H3-NC"]);
      const ratios = new Set(["21:9","16:9","4:3","1:1","3:4","9:16"]);
      const resolutions = new Set(["480P","768P","1080P","2K"]);
      if (!prompt || prompt.length > 7000) return json({error:"Prompt must contain between 1 and 7000 characters"},400,cors);
      if (!models.has(model)) return json({error:"Unsupported MiniMax video model"},400,cors);
      const minDuration = model.includes("Max") ? 5 : 4;
      if (!Number.isInteger(duration) || duration < minDuration || duration > 15) return json({error:"Duration must be an integer from "+minDuration+" to 15 seconds for this model"},400,cors);
      if (!ratios.has(ratio)) return json({error:"Choose a supported aspect ratio"},400,cors);
      if (!resolutions.has(resolution)) return json({error:"Choose a supported resolution"},400,cors);
      const resolutionRules = {
        "MiniMax-H3":["480P","768P","2K"],
        "MiniMax-H3-Highspeed":["480P","768P"],
        "MiniMax-H3-Lite":["480P","768P"],
        "MiniMax-H3-Max":["480P","768P","1080P"],
        "MiniMax-H3-Max-Turbo":["480P","768P","1080P"],
        "MiniMax-H3-MG":["768P","2K"],
        "MiniMax-H3-NC":["480P","768P"]
      };
      if (!resolutionRules[model].includes(resolution)) return json({error:"Resolution "+resolution+" is not supported by "+model},400,cors);
      try {
        const response = await fetch("https://api.minimax.io/v2/video_generation",{
          method:"POST",
          headers:{"Authorization":"Bearer "+env.MINIMAX_API_KEY,"Content-Type":"application/json"},
          body:JSON.stringify({model,content:[{type:"text",text:prompt}],resolution,duration,ratio,generate_audio:generateAudio,response_format:"task"})
        });
        if (!response.ok) return await safeError("MiniMax video",response,cors);
        const data = await response.json();
        if (!data.task_id) return json({error:"MiniMax did not return a task_id",provider:data},502,cors);
        return json({task_id:data.task_id,model,status:"queued"},202,cors);
      } catch (error) {
        return json({error:"MiniMax video request failed",detail:String(error).slice(0,240)},502,cors);
      }
    }

    if (url.pathname.startsWith("/api/video/")) {
      if (request.method !== "GET") return json({error:"Method not allowed"},405,cors);
      if (!env.MINIMAX_API_KEY) return json({error:"The server has no MINIMAX_API_KEY configured"},503,cors);
      const taskId = url.pathname.slice("/api/video/".length);
      if (!/^\\d{8,30}$/.test(taskId)) return json({error:"Invalid task ID"},400,cors);
      try {
        const response = await fetch("https://api.minimax.io/v2/query/video_generation/"+encodeURIComponent(taskId),{
          method:"GET",headers:{"Authorization":"Bearer "+env.MINIMAX_API_KEY}
        });
        if (!response.ok) return await safeError("MiniMax video status",response,cors);
        const data = await response.json();
        const task = data.task || data;
        return json({task_id:task.id||taskId,status:task.status||"unknown",video_url:task.content?.url||null,error:task.error||task.message||null,model:task.model||null,resolution:task.resolution||null,duration:task.duration||null},200,cors);
      } catch (error) {
        return json({error:"MiniMax status request failed",detail:String(error).slice(0,240)},502,cors);
      }
    }

    return json({error:"Not found"},404,cors);
  }
};
