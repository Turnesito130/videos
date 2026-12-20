const fs = require('node:fs');
const assert = require('node:assert/strict');

const source = fs.readFileSync('server/worker.js', 'utf8');
const worker = new Function('fetch', source.replace('export default {', 'return {'))(async () => {
  throw new Error('Unexpected upstream request');
});
const env = { ALLOWED_ORIGIN: 'https://studio.test', MINIMAX_API_KEY: 'test-secret' };
const request = (path, method='GET', body) => new Request('https://worker.test'+path, {
  method,
  headers: { Origin: 'https://studio.test', ...(body ? {'Content-Type':'application/json'} : {}) },
  ...(body ? {body:JSON.stringify(body)} : {})
});
const json = async response => response.json();

(async () => {
  let response = await worker.fetch(new Request('https://worker.test/api/video', {
    method:'POST', headers:{Origin:'https://evil.test','Content-Type':'application/json'},
    body:JSON.stringify({prompt:'test'})
  }), env);
  assert.equal(response.status,403,'Reject requests from an unapproved origin');

  response = await worker.fetch(request('/api/video','POST',{prompt:'test',model:'not-a-model'}),env);
  assert.equal(response.status,400,'Reject unsupported MiniMax models before calling upstream');

  response = await worker.fetch(request('/api/video/invalid'),env);
  assert.equal(response.status,400,'Reject malformed task IDs');

  const calls = [];
  const mockFetch = async (url, options={}) => {
    calls.push({url:String(url),options});
    if(String(url)==='https://api.minimax.io/v2/video_generation') {
      return new Response(JSON.stringify({task_id:'123456789'}),{status:200,headers:{'Content-Type':'application/json'}});
    }
    if(String(url)==='https://api.minimax.io/v2/query/video_generation/123456789') {
      return new Response(JSON.stringify({task:{id:'123456789',status:'succeeded',model:'MiniMax-H3',content:{url:'https://cdn.example.test/clip.mp4'},resolution:'768P',duration:5}}),{status:200,headers:{'Content-Type':'application/json'}});
    }
    throw new Error('Unexpected URL '+url);
  };
  const testedWorker = new Function('fetch', source.replace('export default {', 'return {'))(mockFetch);
  response = await testedWorker.fetch(request('/api/video','POST',{prompt:'A cinematic sunrise',model:'MiniMax-H3-Lite',duration:5,resolution:'768P',ratio:'16:9',generate_audio:false}),env);
  assert.equal(response.status,202,'Create a MiniMax generation task asynchronously');
  const created = await json(response);
  assert.equal(created.task_id,'123456789');
  assert.equal(created.status,'queued');
  assert.match(calls[0].options.headers.Authorization,/^Bearer /);
  assert.equal(JSON.parse(calls[0].options.body).content[0].text,'A cinematic sunrise');

  response = await testedWorker.fetch(request('/api/video/123456789'),env);
  assert.equal(response.status,200,'Query a MiniMax task');
  const task = await json(response);
  assert.equal(task.status,'succeeded');
  assert.equal(task.video_url,'https://cdn.example.test/clip.mp4');
  assert.equal(calls.length,2,'Only create and query calls should reach MiniMax');

  response = await worker.fetch(request('/api/tts','POST',{provider:'deepgram',voice:'aura-2-thalia-en',text:'Hello'}),{ALLOWED_ORIGIN:env.ALLOWED_ORIGIN});
  assert.equal(response.status,503,'Missing speech provider secrets must fail safely');

  console.log('Nucna Worker: pruebas correctas.');
  console.log('✓ CORS/origin protection and input validation');
  console.log('✓ MiniMax task creation and status query');
  console.log('✓ Provider secrets remain server-side');
})().catch(error => { console.error(error); process.exitCode=1; });
