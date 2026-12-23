// Static, trusted HTML shells. User content is escaped separately.
export const portfolio = String.raw`<div class="portfolio-backdrop" aria-hidden="true"><img class="vector " aria-hidden="true" alt="" src="/images/ribbon.svg" data-art="Background line art"></div>

<header><div class="wrap top">
<a class="logo" href="#work" aria-label="Fahim Zaman home"><img src="/images/favicon.svg" alt="FM" data-art="FM logo"></a><nav aria-label="Portfolio"><a href="#work" aria-current="page"><fz-copy data-i="0">Work</fz-copy></a><a href="#about"><fz-copy data-i="2">About</fz-copy></a><a href="/vlog"><fz-copy data-i="107">Vlog</fz-copy></a><a href="#fun"><fz-copy data-i="1">Fun</fz-copy></a><a class="resume" href="/#resume" target="_blank" rel="noopener noreferrer"><fz-copy data-i="3">Resume</fz-copy> <img class="vector lucide lucide-arrow-up-right" aria-hidden="true" alt="" src="/images/icon-arrow-up-right.svg" width="17" height="17"></a></nav>
</div></header>

<main id="work" class="wrap"><section class="hero" aria-label="Introduction"><div class="headline">
<h1><fz-copy data-i="4">Hello, I’m Fahim Zaman</fz-copy></h1>
<p class="offer"><fz-copy data-i="5">I can help you with</fz-copy></p>
<div class="roles" role="group" aria-label="Marketing Strategy, Video Editing, Branding, Graphic Design">
<span class="service" aria-hidden="true">Marketing Strategy</span><span class="all-services">Marketing Strategy · Video Editing · Branding · Graphic Design</span>
</div>
<div class="facts">
<div>
<span><img class="vector lucide lucide-briefcase-business" aria-hidden="true" alt="" src="/images/icon-briefcase-business.svg" width="24" height="24"><fz-copy data-i="6">Currently at</fz-copy></span><fz-copy data-i="7">Techwitpro</fz-copy></div>
<div>
<span><img class="vector lucide lucide-globe" aria-hidden="true" alt="" src="/images/icon-globe.svg" width="24" height="24"><fz-copy data-i="8">Based in</fz-copy></span><fz-copy data-i="9">Dhaka, Bangladesh</fz-copy></div>
</div>
</div>
<aside><div class="face">
<div class="round"><img src="/images/profile.webp" alt="Fahim Zaman" data-art="Work portrait"></div>
<img class="vector " aria-hidden="true" alt="" src="/images/portrait-accent.svg" data-art="Portrait accent">
</div>
<div class="bio">
<h2><fz-copy data-i="10">Nice to meet you!</fz-copy></h2>
<p><fz-copy data-i="11">I help businesses grow and build strong brands.</fz-copy></p>
</div>
<div class="social">
<a href="mailto:fahimzaman550@gmail.com" aria-label="Mail" title="Mail" data-email="true"><img class="vector lucide lucide-mail" aria-hidden="true" alt="" src="/images/icon-mail.svg" width="24" height="24"></a><a href="https://wa.me/8801897581549" aria-label="WhatsApp" title="WhatsApp" target="_blank" rel="noopener noreferrer" data-network="WhatsApp"><img class="vector " aria-hidden="true" alt="" src="/images/whatsapp.svg"></a><a href="https://www.instagram.com/fahimzaman550/" aria-label="Instagram" title="Instagram" target="_blank" rel="noopener noreferrer" data-network="Instagram"><img class="vector " aria-hidden="true" alt="" src="/images/instagram.svg"></a><a aria-label="Behance" title="Behance" href="https://www.behance.net/fahimzaman550" target="_blank" rel="noopener noreferrer" data-network="Behance"><img class="vector " aria-hidden="true" alt="" src="/images/behance.svg"></a>
</div></aside></section><section class="work" id="my-work" aria-labelledby="selection"><div class="heading">
<h2 id="selection"><fz-copy data-i="12">My Work</fz-copy></h2>
<div class="toggle" role="group" aria-label="Layout">
<button title="Grid view" aria-label="Grid view" aria-pressed="true"><img class="vector lucide lucide-layout-grid" aria-hidden="true" alt="" src="/images/icon-layout-grid.svg" width="24" height="24"></button><button title="List view" aria-label="List view" aria-pressed="false"><img class="vector lucide lucide-list" aria-hidden="true" alt="" src="/images/icon-list.svg" width="24" height="24"></button>
</div>
</div>
<div class="cards"></div></section><section class="reach" id="contact" aria-labelledby="contact-title"><div class="reach-copy">
<h2 id="contact-title"><fz-copy data-i="13">Book a</fz-copy><br><em><fz-copy data-i="14">meeting.</fz-copy></em>
</h2>
<p><fz-copy data-i="15">Have a project in mind? Tell me what you’re planning and let’s find a time to talk.</fz-copy></p>
<div class="mailrow">
<a href="mailto:fahimzaman550@gmail.com" data-email="true">fahimzaman550@gmail.com</a><button title="Copy email" aria-label="Copy email"><img class="vector lucide lucide-copy" aria-hidden="true" alt="" src="/images/icon-copy.svg" width="24" height="24"></button><span role="status"></span>
</div>
<div class="social">
<a href="mailto:fahimzaman550@gmail.com" aria-label="Mail" title="Mail" data-email="true"><img class="vector lucide lucide-mail" aria-hidden="true" alt="" src="/images/icon-mail.svg" width="24" height="24"></a><a href="https://wa.me/8801897581549" aria-label="WhatsApp" title="WhatsApp" target="_blank" rel="noopener noreferrer" data-network="WhatsApp"><img class="vector " aria-hidden="true" alt="" src="/images/whatsapp.svg"></a><a href="https://www.instagram.com/fahimzaman550/" aria-label="Instagram" title="Instagram" target="_blank" rel="noopener noreferrer" data-network="Instagram"><img class="vector " aria-hidden="true" alt="" src="/images/instagram.svg"></a><a aria-label="Behance" title="Behance" href="https://www.behance.net/fahimzaman550" target="_blank" rel="noopener noreferrer" data-network="Behance"><img class="vector " aria-hidden="true" alt="" src="/images/behance.svg"></a>
</div>
</div>
<form class="frost inquiry" aria-label="Request a meeting with Fahim" method="post" action="/api/meeting"><fieldset>
<label><fz-copy data-i="16">Your name</fz-copy><input autocomplete="name" required="" pattern=".*\S.*" maxlength="140" placeholder="Full name" name="name"></label><label><fz-copy data-i="17">Your email address</fz-copy><input type="email" required="" autocomplete="email" maxlength="254" placeholder="you@company.com" name="email"></label><label><fz-copy data-i="18">Purpose of meeting</fz-copy><textarea rows="4" name="details" maxlength="3500" required="" placeholder="Tell me about your project and what you’d like to discuss."></textarea></label><input class="trap" aria-hidden="true" aria-label="Leave blank" autocomplete="off" tabindex="-1" name="website"><div class="submitline"><button type="submit"><fz-copy data-i="19">Book a Meeting Now</fz-copy></button></div>
<small><fz-copy data-i="20"></fz-copy></small><div class="meeting-result" role="status" aria-live="polite" hidden></div>
</fieldset></form></section></main>

<main class="wrap fun-page" id="fun" hidden="hidden"><section class="fun-intro"><h1><fz-copy data-i="21">Fun</fz-copy><span><fz-copy data-i="22">.</fz-copy></span>
</h1>
<p><fz-copy data-i="23">When I’m not editing videos, designing brands or planning campaigns, I love exploring new places, experimenting in the kitchen and capturing little moments of life. Some of these passions have been with me since childhood.</fz-copy></p></section><section class="album" aria-label="Personal albums"><div role="tablist" aria-label="Albums" class="album-tabs">
<button role="tab" id="tab-travel" aria-controls="album-0" aria-selected="true" tabindex="0">Travel</button><button role="tab" id="tab-food" aria-controls="album-1" aria-selected="false" tabindex="-1">Food</button><button role="tab" id="tab-photography" aria-controls="album-2" aria-selected="false" tabindex="-1">Photography</button><button role="tab" id="tab-art" aria-controls="album-3" aria-selected="false" tabindex="-1">Arts</button>
</div>
<div role="tabpanel" id="album-0" aria-labelledby="tab-travel">
<p class="album-copy">I love visiting new places, meeting new people and learning about different cultures. I’m always up for a spontaneous trip, especially with good company.</p>
<div class="album-grid trio"></div>
</div>
<div role="tabpanel" id="album-1" aria-labelledby="tab-food" hidden="hidden">
<p class="album-copy">I love eating, but I also love being the person behind the stove. Whenever I try something delicious, I get curious about how I can make it myself.</p>
<div class="album-grid trio"></div>
</div>
<div role="tabpanel" id="album-2" aria-labelledby="tab-photography" hidden="hidden">
<p class="album-copy">Photography has been one of my biggest passions since childhood. I’m that person who stops in the middle of a walk just to take a picture.</p>
<div class="album-grid trio"></div>
</div>
<div role="tabpanel" id="album-3" aria-labelledby="tab-art" hidden="hidden">
<p class="album-copy">Sketching and painting have been a part of my life since childhood. I still enjoy sitting down with a pencil and letting my imagination take over.</p>
<div class="album-grid trio"></div>
</div></section></main>

<main id="about" class="wrap" hidden="hidden"><section class="ab-hero" aria-labelledby="ab-title"><div class="ab-intro">
<h1 id="ab-title"><fz-copy data-i="24">Fahim</fz-copy> <span><fz-copy data-i="25">Zaman</fz-copy></span>
</h1>
<p class="ab-lead"><fz-copy data-i="26">I help businesses grow and build brands people remember.</fz-copy></p>
<p><fz-copy data-i="27">I plan marketing campaigns, design brand identities and edit videos that show customers what makes a product worth choosing.</fz-copy></p>
<div class="ab-meta">
<span><img class="vector lucide lucide-briefcase-business" aria-hidden="true" alt="" src="/images/icon-briefcase-business.svg" width="24" height="24"> <fz-copy data-i="28">Marketing Director at Techwitpro</fz-copy></span><span><img class="vector lucide lucide-map-pin" aria-hidden="true" alt="" src="/images/icon-map-pin.svg" width="24" height="24"> <fz-copy data-i="29">Dhaka, Bangladesh</fz-copy></span>
</div>
<div class="ab-actions">
<a class="ab-primary" href="#my-work"><fz-copy data-i="30">View my work</fz-copy> <img class="vector lucide lucide-arrow-up-right" aria-hidden="true" alt="" src="/images/icon-arrow-up-right-19.svg" width="19" height="19"></a><div class="social">
<a href="mailto:fahimzaman550@gmail.com" aria-label="Mail" title="Mail" data-email="true"><img class="vector lucide lucide-mail" aria-hidden="true" alt="" src="/images/icon-mail.svg" width="24" height="24"></a><a href="https://wa.me/8801897581549" aria-label="WhatsApp" title="WhatsApp" target="_blank" rel="noopener noreferrer" data-network="WhatsApp"><img class="vector " aria-hidden="true" alt="" src="/images/whatsapp.svg"></a><a href="https://www.instagram.com/fahimzaman550/" aria-label="Instagram" title="Instagram" target="_blank" rel="noopener noreferrer" data-network="Instagram"><img class="vector " aria-hidden="true" alt="" src="/images/instagram.svg"></a><a aria-label="Behance" title="Behance" href="https://www.behance.net/fahimzaman550" target="_blank" rel="noopener noreferrer" data-network="Behance"><img class="vector " aria-hidden="true" alt="" src="/images/behance.svg"></a>
</div>
</div>
</div>
<div class="ab-photo"><img fetchpriority="high" width="1626" height="2048" src="/images/fahim-portrait.webp" alt="Fahim Zaman in a dark suit" data-art="About portrait"></div></section><section class="ab-section" aria-labelledby="story"><div class="ab-split">
<h2 id="story"><fz-copy data-i="31">My Story</fz-copy></h2>
<div class="ab-copy">
<p><fz-copy data-i="32">It all started with a love for photography and a dream of building something of my own.</fz-copy></p>
<p><fz-copy data-i="33">Growing up, I loved taking photos. What began as a simple desire to make my pictures look better gradually turned into a passion for photo editing, video editing and design.</fz-copy></p>
<p><fz-copy data-i="34">Watching my father run his business also sparked my interest in entrepreneurship. I became curious about how businesses grow, what influences people’s decisions and how strong brands are built.</fz-copy></p>
<p><fz-copy data-i="35">Marketing brought these two passions together. Today, I’ve turned my passion into my profession, helping businesses grow and build stronger brands while building one of my own.</fz-copy></p>
</div>
</div>
<div class="ab-grid ab-principles">
<article><h3><fz-copy data-i="36">What sets me apart</fz-copy></h3>
<p><fz-copy data-i="37">My experience in marketing, design, video editing and entrepreneurship allows me to see the bigger picture. I bring these skills together to make better decisions that align creativity with business goals.</fz-copy></p></article><article><h3><fz-copy data-i="38">How I solve problems</fz-copy></h3>
<p><fz-copy data-i="39">I approach challenges by understanding the business goals, the audience and the bigger picture. Then I develop solutions that balance creativity with business needs.</fz-copy></p></article><article><h3><fz-copy data-i="40">My vision</fz-copy></h3>
<p><fz-copy data-i="41">I want to become someone businesses can rely on for creative direction, marketing strategy and long-term growth.</fz-copy></p></article>
</div></section><section class="ab-section" aria-labelledby="experience"><h2 id="experience"><fz-copy data-i="42">Experience</fz-copy></h2>
<div class="ab-history"></div></section><section class="ab-section" aria-labelledby="expertise"><h2 id="expertise"><fz-copy data-i="43">Expertise</fz-copy></h2>
<div class="ab-grid ab-skills"></div>
<h3 class="ab-tools-title"><fz-copy data-i="60">Tools I use</fz-copy></h3>
<ul class="ab-tools">
<li>
<span aria-hidden="true"><fz-copy data-i="61">Ps</fz-copy></span><fz-copy data-i="62">Photoshop</fz-copy></li>
<li>
<span aria-hidden="true"><fz-copy data-i="63">Ai</fz-copy></span><fz-copy data-i="64">Illustrator</fz-copy></li>
<li>
<span aria-hidden="true"><fz-copy data-i="65">Lr</fz-copy></span><fz-copy data-i="66">Lightroom</fz-copy></li>
<li>
<span aria-hidden="true"><fz-copy data-i="67">Pr</fz-copy></span><fz-copy data-i="68">Premiere Pro</fz-copy></li>
<li>
<span aria-hidden="true"><fz-copy data-i="69">Ae</fz-copy></span><fz-copy data-i="70">After Effects</fz-copy></li>
<li>
<span aria-hidden="true"><img class="vector lucide lucide-sparkles" aria-hidden="true" alt="" src="/images/icon-sparkles.svg" width="21" height="21"></span><fz-copy data-i="71">AI tools</fz-copy></li>
</ul></section><section class="ab-section" aria-labelledby="awards"><h2 id="awards"><fz-copy data-i="72">Awards &amp; Recognition</fz-copy></h2>
<div class="ab-photos">
<button aria-label="Enlarge Brand Builder Award photo" aria-haspopup="dialog"><span class="ab-frame"><img loading="lazy" src="/images/brand-builder.webp" alt="Fahim holding his Brand Builder Award at WitEscape"><span><img class="vector lucide lucide-expand" aria-hidden="true" alt="" src="/images/icon-expand.svg" width="18" height="18"></span></span><strong>Brand Builder Award</strong><span>Techwitpro · 2025</span></button><button aria-label="Enlarge Certificate of Brand Excellence photo" aria-haspopup="dialog"><span class="ab-frame"><img loading="lazy" src="/images/gray-leadership.webp" alt="Fahim receiving the certificate and trophy at the Gray Leadership Conference"><span><img class="vector lucide lucide-expand" aria-hidden="true" alt="" src="/images/icon-expand.svg" width="18" height="18"></span></span><strong>Certificate of Brand Excellence</strong><span>Gray Lifestyle · 2026</span></button>
</div>
<dialog class="ab-lightbox" aria-label="Recognition gallery"><div>
<button type="button" class="circle ab-close" aria-label="Close gallery"><img class="vector lucide lucide-x" aria-hidden="true" alt="" src="/images/icon-x.svg" width="20" height="20"></button><img loading="lazy" src="/images/brand-builder.webp" alt="Fahim holding his Brand Builder Award at WitEscape"><div class="ab-controls">
<button class="circle" aria-label="Previous photo"><img class="vector lucide lucide-chevron-left" aria-hidden="true" alt="" src="/images/icon-chevron-left.svg" width="24" height="24"></button><div aria-live="polite">
<strong>Brand Builder Award</strong><br>Techwitpro · 2025 · 1 / 3</div>
<button class="circle" aria-label="Next photo"><img class="vector lucide lucide-chevron-right" aria-hidden="true" alt="" src="/images/icon-chevron-right.svg" width="24" height="24"></button>
</div>
</div></dialog></section><section class="ab-section ab-split ab-education" aria-labelledby="education"><h2 id="education"><fz-copy data-i="73">Education</fz-copy></h2>
<div>
<article><span><fz-copy data-i="74">2022 – 2024</fz-copy></span><div>
<h3><fz-copy data-i="75">BBA coursework in Marketing</fz-copy></h3>
<p><fz-copy data-i="76">Uttara Anwara Model College</fz-copy></p>
</div></article><article><span><fz-copy data-i="77">2021</fz-copy></span><div>
<h3><fz-copy data-i="78">Higher Secondary Certificate</fz-copy></h3>
<p><fz-copy data-i="79">Kaligaon Government High School &amp; College</fz-copy></p>
</div></article><article><span><fz-copy data-i="80">2019</fz-copy></span><div>
<h3><fz-copy data-i="81">Secondary School Certificate</fz-copy></h3>
<p><fz-copy data-i="82">Kaligaon Government High School</fz-copy></p>
</div></article>
</div></section><section class="ab-section ab-end"><h2><fz-copy data-i="83">Have a project</fz-copy> <em><fz-copy data-i="84">in mind?</fz-copy></em>
</h2>
<div class="ab-actions"><a class="ab-primary" href="#contact"><fz-copy data-i="85">Book a meeting</fz-copy> <img class="vector lucide lucide-arrow-up-right" aria-hidden="true" alt="" src="/images/icon-arrow-up-right-19.svg" width="19" height="19"></a></div></section></main>

<main class="resume-reader" id="resume" hidden="hidden"><div class="resume-reader-bar">
<a href="#about"><img class="vector lucide lucide-arrow-left" aria-hidden="true" alt="" src="/images/icon-arrow-left.svg" width="17" height="17"><fz-copy data-i="105">Fahim Zaman</fz-copy></a><a class="save-pdf" href="/images/Fahim-Zaman-Resume.pdf" download="Fahim-Zaman-Resume.pdf"><img class="vector lucide lucide-download" aria-hidden="true" alt="" src="/images/icon-download.svg" width="17" height="17"><fz-copy data-i="106">Download PDF</fz-copy></a>
</div>
<div class="resume-paper" id="paper">
<img src="/images/resume-page.png" width="1786" height="2526" alt="Fahim Zaman, Marketing Director, Video Editor and Brand Designer. One-page resume with experience, expertise, tools, awards and education."><a href="/images/Fahim-Zaman-Resume.pdf">Open PDF</a>
</div></main>

<footer id="footer" class="site-footer"><div class="wrap footer-inner">
<div class="footer-grid">
<div class="footer-brand">
<a class="footer-mark" href="#work" aria-label="Fahim Zaman home"><img src="/images/favicon.svg" alt="FM" data-art="FM logo"></a><p><fz-copy data-i="86">Fahim Zaman</fz-copy></p>
<a class="freelance" href="#contact"><fz-copy data-i="87">Freelance inquiries</fz-copy></a>
</div>
<div class="footer-column" role="navigation" aria-label="Quick links">
<h2><fz-copy data-i="88">Quick Links</fz-copy></h2>
<a href="#work"><fz-copy data-i="89">Home</fz-copy></a><a href="#my-work"><fz-copy data-i="90">My Work</fz-copy></a><a href="#about"><fz-copy data-i="91">About Me</fz-copy></a><a href="/vlog"><fz-copy data-i="107">Vlog</fz-copy></a><a href="#fun"><fz-copy data-i="92">Fun</fz-copy></a>
<a href="/admin" class="login-link">Login</a></div>
<div class="footer-column">
<h2><fz-copy data-i="93">Connect With Me</fz-copy></h2>
<div class="footer-networks">
<a href="mailto:fahimzaman550@gmail.com" aria-label="Mail" title="Mail" data-email="true"><img class="vector " aria-hidden="true" alt="" src="/images/icon-mail-18.svg"><span><fz-copy data-i="94">Mail</fz-copy></span></a><a href="https://wa.me/8801897581549" aria-label="WhatsApp" title="WhatsApp" target="_blank" rel="noopener noreferrer" data-network="WhatsApp"><img class="vector " aria-hidden="true" alt="" src="/images/whatsapp.svg"><span><fz-copy data-i="95">WhatsApp</fz-copy></span></a><a href="https://www.instagram.com/fahimzaman550/" aria-label="Instagram" title="Instagram" target="_blank" rel="noopener noreferrer" data-network="Instagram"><img class="vector " aria-hidden="true" alt="" src="/images/instagram.svg"><span><fz-copy data-i="96">Instagram</fz-copy></span></a><a aria-label="Behance" title="Behance" href="https://www.behance.net/fahimzaman550" target="_blank" rel="noopener noreferrer" data-network="Behance"><img class="vector " aria-hidden="true" alt="" src="/images/behance.svg"><span><fz-copy data-i="97">Behance</fz-copy></span></a>
</div>
</div>
<div class="footer-column footer-actions">
<h2><fz-copy data-i="98">Work With Me</fz-copy></h2>
<a href="#contact"><img class="vector lucide lucide-calendar-days" aria-hidden="true" alt="" src="/images/icon-calendar-days.svg" width="18" height="18"><fz-copy data-i="99">Book a meeting</fz-copy></a><a href="mailto:fahimzaman550@gmail.com" data-email="true"><img class="vector lucide lucide-mail" aria-hidden="true" alt="" src="/images/icon-mail-18.svg" width="18" height="18"><fz-copy data-i="100">Email me</fz-copy></a><a class="footer-resume" href="/#resume" target="_blank" rel="noopener noreferrer"><fz-copy data-i="101">Resume</fz-copy> <img class="vector lucide lucide-arrow-up-right" aria-hidden="true" alt="" src="/images/icon-arrow-up-right.svg" width="17" height="17"></a>
</div>
</div>
<div class="footer-bottom">
<span><fz-copy data-i="102">© 2026 Fahim Zaman.</fz-copy> <span class="rights"><fz-copy data-i="103">All rights reserved.</fz-copy></span></span><a href="#work" class="backtop"><fz-copy data-i="104">Back to top</fz-copy></a>
</div>
</div></footer>

<dialog class="photo-view" aria-label="Photo viewer"><div class="photo-frame">
<img src="/images/sample-0.webp" alt="A red jeep in the hills"><button aria-label="Close photo" class="circle photo-close"><img class="vector lucide lucide-x" aria-hidden="true" alt="" src="/images/icon-x-24.svg" width="24" height="24"></button><button class="circle prev" aria-label="Previous photo"><img class="vector lucide lucide-chevron-left" aria-hidden="true" alt="" src="/images/icon-chevron-left.svg" width="24" height="24"></button><button class="circle next" aria-label="Next photo"><img class="vector lucide lucide-chevron-right" aria-hidden="true" alt="" src="/images/icon-chevron-right.svg" width="24" height="24"></button>
</div>
<div class="photo-caption" aria-live="polite">
<span>A red jeep in the hills</span><span>1 / 3</span>
</div></dialog>`;
export const studio = `<div id="app"><p class="loading">Opening your workspace…</p></div>
<dialog id="crop" aria-label="Image editor"></dialog>
<div id="notice" role="status" hidden></div>`;
