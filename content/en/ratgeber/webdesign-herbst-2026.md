---
slug: "webdesign-herbst-2026"
title: "Web Design in Motion"
date: "2026-12-09"
updated: "2026-12-10"
category: "Web design"
eyebrow: "Web Design & Browsers"
excerpt: "How scroll-driven images, Code Layers and AI image layers change web design—and what teams still need to check before publication."
readTime: 4
coverImage: /ratgeber/webdesign-herbst-2026-light-20261210/assets/art/s1-scene.webp
editorial_reviewed: false
ai_assistance: true
ai_disclosure_mode: required-text
cover_disclosure: ai-generated
tags:
  - "Web design"
  - "Scroll-driven animations"
  - "CSS"
  - "Prototyping"
relatedTools:
  - title: "Figma"
    href: "/en/tools/figma/"
  - title: "Google AI Studio"
    href: "/en/tools/google-ai-studio/"
  - title: "Playwright"
    href: "/en/tools/playwright/"
---
# Web Design in Motion

Since autumn 2026, a scroll-led feature has been easier to design in the browser. Firefox 159 switched on scroll-driven animations by default on October 27, bringing the capability to current releases across the major browser engines. A designer can see earlier how the page behaves while someone reads it. [Firefox 159 release notes](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/159)

For a small web team, that changes when an editor can make a call. On a working page, she can tell whether a moving illustration makes a relationship clearer or pulls attention away from the paragraph. Which parts of the work have actually sped up since autumn, and how can the team tell when the page is ready?

## A draft you can use

On October 15, [Figma](/en/tools/figma/) opened the Code Layers beta. It lets teams try interactive prototypes backed by running code on the shared canvas. Figma also began rolling out Specs in open beta, bringing written requirements and design decisions closer to the prototypes they describe. [Figma’s October announcement](https://www.figma.com/blog/build-by-design/)

In November, Figma illustrated the idea with a delivery address picker for a fictional app. Search, a map picker and a list of saved addresses sat on the same canvas. A team looking at those options can ask a practical question: can someone finish with an incomplete address? That takes representative data and a visible state for an empty search. Three polished screens help with the choice once someone can try the steps. [Figma Workflow Lab](https://www.figma.com/blog/workflow-lab-build-with-code-on-the-canvas-using-the-figma-agent-and-code-layers/)

## What the browser handles now

In September, Firefox 155 added the CSS `progress()` function, which returns a measure of progress through a defined range. That put the function in the Baseline Newly available category. Scroll-driven animations reached the same status in October. With them, the browser can tie an image’s movement to how far someone has scrolled. Two parts of a picture can move at different rates to show where they sit in relation to each other, while the article keeps its usual reading pace. [September web platform update](https://web.dev/blog/web-platform-09-2026?hl=en) · [October web platform update](https://web.dev/blog/web-platform-10-2026)

This is where a quick draft and a page ready for readers diverge. Baseline tracks whether the browsers it covers support a feature. The team still needs to check whether the paragraphs fit on a narrow phone, whether an older device renders the layers smoothly and whether the page respects the reader’s reduced-motion preference. [What Baseline covers](https://web.dev/baseline) · [How browsers expose reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)

## Build a picture in layers

On December 8, Google introduced [Nano Banana 3](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/) with transparent backgrounds and tools for editing individual elements. For a feature story, a team could place two cutouts in front of a photographic backdrop. Giving the nearer plane more travel than the backdrop creates the impression of depth from flat images. In [Google AI Studio](/en/tools/google-ai-studio/), you can try outputs with transparent backgrounds.

Framing becomes part of the edit. On a short laptop screen, the designer checks the last line of a section where its scene travels farthest. If a bright edge cuts through the letters, move the image clear of the text. The opening artwork is enough for the first load. The other chapters’ images can load as they get closer to the viewport.

## Review it without the motion

Before signing off, editorial and frontend should read the whole article with reduced motion enabled. On a narrow device, every paragraph, link and control should be available in the same order. Then scroll through the moving version in both directions. With [Playwright](/en/tools/playwright/), you can repeat this sequence at set viewport sizes. Check for any overlap between text and artwork or jumps at chapter boundaries. The network log shows which files arrive before the first paragraph.

Ask what each effect makes easier to understand. Movement that shows which part sits in front of another can earn its place. If the team has to explain the effect before anyone understands why it is there, publish the still composition. That leaves more of the time saved this autumn for decisions readers will actually notice.
