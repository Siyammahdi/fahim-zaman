import test from 'node:test';
import assert from 'node:assert/strict';
import {galleryLink,extractPanels,discover,downloadPanel} from '../lib/behance.mjs';
const gallery='https://www.behance.net/gallery/253235539/Nateshor-Agro-LTD';
const embed='https://www.behance.net/embed/project/253235539?ilo0=1';
const base='https://mir-s3-cdn-cf.behance.net/project_modules/';
const first=base+'1400_webp/abe972253235539.6a6365cdd6068.png';
const second=base+'1400_webp/2cfdd0253235539.6a68eed712bc1.png';
test('Gallery links, module order and responsive sources',()=>{
 assert.equal(galleryLink(gallery+'?platform=direct').url,gallery);
 assert.equal(galleryLink(embed).id,'253235539');
 assert.equal(galleryLink('https://www.behance.net.other.example/gallery/123'),null);
 const html=[first.replace('1400','600'),first,second,second.replace('253235539','253235548')].join(' ');
 assert.deepEqual(extractPanels(html,'253235539'),[first,second]);
});
test('Import resolves a canonical link, refuses off-project downloads and rejects challenges',async t=>{
 const fn=t.mock.method(globalThis,'fetch',async url=>{
   if(url===gallery)return new Response(first+' '+second,{headers:{'content-type':'text/html'}});
   return new Response(null,{status:302,headers:{location:gallery}});
 });
 assert.deepEqual(await discover(embed),[first,second]);
 await assert.rejects(downloadPanel(gallery,'https://example.com/1.png'));
 await assert.rejects(downloadPanel(gallery,second.replace('253235539','238000000')));
 assert.equal(fn.mock.callCount(),2);
 fn.mock.mockImplementation(async()=>new Response('<title>Client Challenge</title>',{headers:{'content-type':'text/html'}}));
 await assert.rejects(discover(gallery),/verification/);
});
