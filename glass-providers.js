/* Provider adapters. Keys live only in the open session and are never saved with projects. */
window.ChromaProviders=(()=>{
  async function readResponse(r){const t=await r.text();let j;try{j=JSON.parse(t);}catch{throw Error('Provider returned an unreadable response.');}
    if(!r.ok)throw Error(j.error?.message||'Provider request failed ('+r.status+').');return j;}
  async function openai(o,fetcher=fetch){
    if(!o.key)throw Error('Enter an OpenAI API key for this session.');
    const headers={Authorization:'Bearer '+o.key},body={model:o.model||'gpt-image-2.5-sunburst',prompt:o.prompt,
      size:o.size||'1024x1024',quality:o.quality||'medium',output_format:o.format||'png',background:o.transparent?'transparent':'auto',n:1};
    let r;
    if(o.references?.length){
      const form=new FormData();for(const [k,v] of Object.entries(body))form.append(k,String(v));
      for(const ref of o.references)form.append('image[]',ref.blob,ref.name||'reference.png');
      if(o.mask)form.append('mask',o.mask,'mask.png');
      r=await fetcher('https://api.openai.com/v1/images/edits',{method:'POST',headers,body:form,signal:o.signal});
    }else r=await fetcher('https://api.openai.com/v1/images/generations',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body),signal:o.signal});
    const j=await readResponse(r),data=j.data?.[0]?.b64_json;if(!data)throw Error('No image returned by OpenAI.');
    return 'data:image/'+(o.format==='jpeg'?'jpeg':o.format==='webp'?'webp':'png')+';base64,'+data;
  }
  async function gemini(o,fetcher=fetch){
    if(!o.key)throw Error('Enter a Gemini API key for this session.');
    const parts=[{text:o.prompt}];for(const ref of o.references||[]){
      const data=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.onerror=rej;r.readAsDataURL(ref.blob);});
      parts.push({inlineData:{mimeType:ref.blob.type||'image/png',data}});
    }
    const model=o.model||'gemini-nano-banana-3';
    const r=await fetcher('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',
      {method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':o.key},
       body:JSON.stringify({contents:[{role:'user',parts}],generationConfig:{responseModalities:['TEXT','IMAGE'],...(o.aspect?{imageConfig:{aspectRatio:o.aspect}}:{})}}),signal:o.signal});
    const j=await readResponse(r),image=j.candidates?.flatMap(c=>c.content?.parts||[]).find(p=>p.inlineData||p.inline_data);
    const data=image?.inlineData||image?.inline_data;if(!data?.data)throw Error('No image returned by Gemini.');
    return 'data:'+(data.mimeType||data.mime_type||'image/png')+';base64,'+data.data;
  }
  function enhance(p,style){return p.trim()+'\nStyle: '+style+'. Clear focal subject, intentional composition, refined lighting and clean edges.';}
  return {openai,gemini,enhance};
})();
