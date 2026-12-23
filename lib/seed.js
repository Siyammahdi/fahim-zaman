'use strict';
const vlogTopics = ['Company Work', 'Behind the Scenes', 'Tutorials', 'Tips', 'Client Stories'];
const vlogStyle = {
  accent: '#deff40',
  background: '#09090b',
  panel: '#161719',
  titleColor: '#f6f6f6',
  body: '#bfc0c3',
  layout: 'Grid',
  columns: 3,
  position: 'Left',
  type: 'Modern',
  radius: 22,
  ratio: 'Landscape',
  date: true,
  excerpt: true,
  feature: true,
  scale: 100,
  spacing: 30,
};
function journalSeed() {
  const pic = (file, alt) => ({ src: '/images/' + file + '.webp', alt });
  const post = (id, title, topic, format, summary, cover, body, images = [], duration = '') => ({
    id,
    slug: id,
    title,
    summary,
    cover,
    topic: vlogTopics[topic],
    format,
    body,
    images,
    duration,
    video: duration ? '/images/selection.mp4' : '',
    url: '',
    date: '2026-12-22',
    author: 'Fahim Zaman',
    seoTitle: '',
    description: '',
    status: 'Published',
    focus: 50,
  });
  return {
    heading: 'Vlog',
    intro: 'A look behind my campaigns, with practical lessons in branding, design and video editing.',
    author: 'Fahim Zaman',
    topics: [...vlogTopics],
    style: { ...vlogStyle },
    featured: 'three-brands-in-sixteen-seconds',
    seoTitle: 'Fahim Zaman’s Vlog | Branding, design and video editing',
    description: '',
    posts: [
      post(
        'three-brands-in-sixteen-seconds',
        'Three brands in 16 seconds',
        1,
        'Video',
        'A quick cut of my work for Step Fast, KOLAB and MettaliX. Here’s how I give each brand its own moment in a short edit.',
        pic('cover', 'A figure in an orange jacket facing the mountains'),
        `Sixteen seconds goes fast. Put three brands in the same edit and the hardest decision is what to leave out.

## One thing to remember

For Step Fast, it’s the orange bag. For KOLAB, it’s the blue identity. For MettaliX, it’s the product idea. I want each shot to give you a moment to recognize one of those things before I move on.

## Try watching it twice

The first time, watch the whole cut. The second time, turn off the sound. Which brand do you remember first? That’s one of the simplest ways to check whether the images can carry the story.`,
        [],
        '0:16',
      ),
      post(
        'step-fast-orange-bag',
        'Why the bag takes center stage',
        4,
        'Photos',
        'Inside a Step Fast retail visual, from the orange palette to the way the shopping bag frames the logo.',
        pic('17', 'Step Fast campaign with an orange shopping bag'),
        `The product in this image is a shopping bag. That changes the brief. I want you to picture the moment someone walks out of a store with the brand in their hand.

## Follow the color

The orange in the styling leads into the bag. The white mark gives your eye a place to stop. Once the image is small enough to fit a phone screen, that contrast matters even more.

## A check before delivery

I shrink the design to thumbnail size and look away for a second. If I can still find the logo when I glance back, the composition is doing its job.`,
      ),
      post(
        'kolab-brand-in-use',
        'A brand identity beyond the logo',
        0,
        'Photos',
        'How KOLAB’s blue and white identity translates from a business card to a classroom.',
        pic('6', 'Blue and white KOLAB classroom with branded wall graphics'),
        `A business card sits a few inches from your eyes. A classroom sign has to read from the opposite side of the room. The same logo has to work in both places.

## Start with the smallest surface

On the card, there’s space for a clean wordmark. On a polo shirt, the smaller symbol does the job. The ID badge has a different priority. Someone needs to read a name at a glance.

## Then step back

The classroom brings those pieces together. A consistent shade of blue carries much of the identity, even on surfaces where the logo only appears once.`,
        [
          pic('2', 'KOLAB wordmark on blue business cards'),
          pic('1', 'Embroidered KOLAB polo shirt'),
          pic('3', 'KOLAB identity cards and lanyards'),
        ],
      ),
      post(
        'make-a-feature-easy-to-understand',
        'Make one product feature easy to understand',
        2,
        'Article',
        'A simple exercise for turning a technical detail into a social post, using MettaliX as an example.',
        pic('15', 'MettaliX heat control graphic using a Ctrl key'),
        `For a MettaliX barbecue grill, heat control is a useful feature. The design challenge is showing what that means before anyone reads the caption.

## 1. Pick one customer question

Can I adjust the heat as I cook? That question gives the post one job.

## 2. Find a familiar image

A keyboard’s Ctrl key makes a quick wordplay on control. A traffic light gives me another way to explain the idea, with three levels people can read instantly.

## 3. Check the promise

A clever graphic still needs a clear product demonstration. For the next shot, show the actual adjustment on the grill so customers can see how it works.`,
        [pic('8', 'Three heat settings shown as a traffic light')],
      ),
      post(
        'before-posting-a-product-ad',
        'Before you publish a product ad',
        3,
        'Article',
        'Three questions to ask when a design looks finished but the message still feels unclear.',
        pic('12', 'A MettaliX delivery campaign showing the package in a lift'),
        `Open your design on a phone. Look at it for two seconds, close it and answer these questions.

## What is being offered?

Try saying it in one short sentence. If the message is free delivery, the image and headline should both help people see that.

## What might someone misunderstand?

Check the offer against the actual product. A photograph can suggest that an accessory comes in the box. If it costs extra, make that clear.

## What happens next?

Give the customer one obvious next step. Then follow it yourself. The product page, price and checkout should match the ad they just saw.`,
      ),
      post(
        'mettalix-delivery-visuals',
        'One delivery box, three different stories',
        1,
        'Photos',
        'A look at how setting and scale change the mood of a MettaliX delivery campaign.',
        pic('11', 'A large MettaliX parcel being wheeled along a street'),
        `I like seeing how much a story changes when the only constant is the same cardboard box.

## Start with the journey

The street scene makes the package feel oversized. In the lift, the delivery feels closer to home. Looking up from inside the box puts the viewer right at the moment of opening it.

## Build a sequence

Placed side by side, the images follow the parcel from the street to the customer. Each frame also works on its own as a social post.`,
        [pic('12', 'The delivery reaches the lift'), pic('13', 'Opening the MettaliX delivery box')],
      ),
    ],
  };
}
function ensureJournal(site) {
  if (!site.vlog) site.vlog = journalSeed();
  site.vlog.style = { ...vlogStyle, ...site.vlog.style };
  return site.vlog;
}

export { vlogStyle, ensureJournal };
