import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";
import Groq from "groq-sdk";
import dotenv from "dotenv";
import readLineSync from 'readline-sync'
dotenv.config();

// ── Clients ────────────────────────────────────────────────────────

const openai    = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const genai     = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const groq      = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ── Tool ──────────────────────────────────────────────────────────────────────
function getWeatherDetails(city = "") {
  if (city.toLowerCase() === "delhi")      return "10°C";
  if (city.toLowerCase() === "chandigarh") return "60°C";
  return "Weather data not available for this city.";
}

/*const USER_MESSAGE = "Hey what is temperature of Delhi?";

// ── Provider implementations ──────────────────────────────────────────────────

async function callOpenAI() {
  const res = await openai.chat.completions.create({
    model: "gpt-4",
    messages: [{ role: "user", content: USER_MESSAGE }],
  });
  return res.choices[0].message.content;
}

async function callAnthropic() {
  const res = await anthropic.messages.create({
    model: "claude-opus-4-5",
    max_tokens: 1024,
    messages: [{ role: "user", content: USER_MESSAGE }],
  });
  return res.content[0].text;
}

async function callGemini() {
  const model  = genai.getGenerativeModel({ model: "gemini-1.5-flash" });
  const result = await model.generateContent(USER_MESSAGE);
  return result.response.text();
}

async function callGroq() {
  const res = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",          // free & fast — swap to mixtral-8x7b-32768 if you prefer
    messages: [{ role: "user", content: USER_MESSAGE }],
  });
  return res.choices[0].message.content;
}

// ── Router ────────────────────────────────────────────────────────────────────

const PROVIDERS = {
  openai:    callOpenAI,
  anthropic: callAnthropic,
  gemini:    callGemini,
  groq:      callGroq,
};

async function chat(provider = "openai") {
  const fn = PROVIDERS[provider];
  if (!fn) {
    throw new Error(`Unknown provider "${provider}". Choose: ${Object.keys(PROVIDERS).join(", ")}`);
  }

  console.log(`\n[${provider.toUpperCase()}] User: ${USER_MESSAGE}`);
  const reply = await fn();
  console.log(`[${provider.toUpperCase()}] Response: ${reply}`);
  return reply;
}

// ── Run all four ──────────────────────────────────────────────────────────────

(async () => {
  for (const provider of Object.keys(PROVIDERS)) {
    try {
      await chat(provider);
    } catch (err) {
      console.error(`[${provider.toUpperCase()}] Error:`, err.message);
    }
  }
})();
*/

const tools={
    "getWeatherDetails":getWeatherDetails
}

const SYSTEM_PROMPT=`You are an AI assistant with START, PLAN, OBSERVATION and output, Wait fir the user prompt and the first PLAN using the available tools,
After, planning ,Take the action with apppropriate tools and wait for observation based on action, Onc you get observation , return ai response based on initial prompt and observations
Strictly follows json output
Available Tools:
-function getWeatherDetails(city:String):String
getWeatherDetails is a function that accepts a city name as string and return weather details

IMPORTANT: Never guess or assume weather values. Always call the tool and wait for the observation.
Strictly follow JSON output format for every response.

Example:
START
{ "type": "user", "user": "What is the sum of weather of delhi and chandigarh?" }
{ "type": "plan", "plan": "I will call the getWeatherDetails for delhi" }
{ "type": "action", "function": "getWeatherDetails", "input": "delhi" }
{ "type": "observation", "observation": "10°C" }
{ "type": "plan", "plan": "I will call getWeatherDetails for chandigarh" }
{ "type": "action", "function": "getWeatherDetails", "input": "chandigarh" }
{ "type": "observation", "observation": "60°C" }
{ "type": "output", "output": "The sum of weather of delhi and Mohali is 70°C" }
`;
const messages=[{role:'system',content:SYSTEM_PROMPT}];
while(true){
 const query=readLineSync.question('>>');
 const q={
    type:'user',
    user:query,
 };
 messages.push({role:'user',content:JSON.stringify(q)});
 while(true){
    const chat =  await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",          // free & fast — swap to mixtral-8x7b-32768 if you prefer
    messages: messages,
    response_format:{type:"json_object"}
  });
  const result=chat.choices[0].message.content;
  messages.push({role:'assistant',content:result});
  const call =JSON.parse(result);
  if(call.type=='output'){
     console.log("🤖", call.output); 
    break;
  }else if(call.type=="action"){
    const fn=tools[call.function];
    const observation=fn(call.input)
    const obs={type:"observation",observation:observation};
    messages.push({role:'user',content:JSON.stringify(obs)});
  }
  
 }
}