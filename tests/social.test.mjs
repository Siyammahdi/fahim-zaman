import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanLink,embedURL,socialInfo} from '../lib/social.mjs';
import {checkSocial} from '../lib/resolve.mjs';
test('Recognizes public provider links and extracts supported embed code',()=>{
 const reel='https://www.facebook.com/reel/1027008803791251';
 assert.equal(cleanLink('https://www.facebook.com/share/r/1GZ7wyM3Vz/?mibextid=abc'),reel);
 assert.equal(cleanLink('<iframe src="https://www.facebook.com/plugins/video.php?href='+encodeURIComponent(reel)+'&amp;autoplay=0"></iframe>'),reel);
 assert.equal(socialInfo('https://m.facebook.com/abc/posts/pfbid123?tracking=1').url,'https://www.facebook.com/abc/posts/pfbid123');
 assert.equal(embedURL('https://www.instagram.com/example/reels/FG-98/?igsh=abc'),'https://www.instagram.com/reel/FG-98/embed/');
 assert.equal(embedURL('<blockquote data-instgrm-permalink="https://www.instagram.com/p/Abc_12/">'),'https://www.instagram.com/p/Abc_12/embed/');
 assert.equal(embedURL('https://www.tiktok.com/@creator/video/123456789'),'https://www.tiktok.com/player/v1/123456789');
 assert.equal(embedURL('https://vimeo.com/1234567'),'https://player.vimeo.com/video/1234567');
 assert.equal(embedURL('https://youtu.be/aes-7GgF44s'),'https://www.youtube-nocookie.com/embed/aes-7GgF44s');
 assert.equal(embedURL('https://facebook.com.other.example/reel/123'),'');
 assert.equal(embedURL('https://www.facebook.com/plugins/video.php?href=https://example.com'),'');
 assert.equal(embedURL('<iframe src="javascript:alert(1)">'),'');
});
test('Share redirects are scoped to the provider and an unavailable embed is flagged',async()=>{
 const calls=[];
 const result=await checkSocial('https://www.facebook.com/share/r/AbC22/',async(url,opts)=>{
  assert.equal(opts.redirect,'manual');
  calls.push(url);
  if(calls.length===1)return new Response(null,{status:302,headers:{location:'https://www.facebook.com/reel/12345678/?rdid=track'}});
  return new Response('<div>This video can&#039;t be embedded</div>');
 });
 assert.equal(calls.length,2);
 assert.equal(result.status,'restricted');
 assert.equal(result.url,'https://www.facebook.com/reel/12345678');
 const alt=await checkSocial('https://www.instagram.com/share/reel/AAA77/',async()=>new Response(null,{status:302,headers:{location:'https://www.instagram.com/reel/testIG/?ref=abc'}}));
 assert.equal(alt.url,'https://www.instagram.com/reel/testIG/');
});
