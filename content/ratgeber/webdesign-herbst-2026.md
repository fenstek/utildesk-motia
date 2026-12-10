---
slug: "webdesign-herbst-2026"
title: "Webdesign im Umbruch"
date: "2026-12-09"
updated: "2026-12-10"
category: "Webdesign"
eyebrow: "Webdesign & Browser"
excerpt: "Wie scrollgesteuerte Bilder, Code Layers und KI-Bildebenen den Webdesign-Entwurf verändern – und welche Prüfungen vor der Veröffentlichung bleiben."
readTime: 4
coverImage: /ratgeber/webdesign-herbst-2026-light-20261210/assets/art/s1-scene.webp
editorial_reviewed: false
ai_assistance: true
ai_disclosure_mode: required-text
cover_disclosure: ai-generated
tags:
  - "Webdesign"
  - "Scroll-gesteuerte Animationen"
  - "CSS"
  - "Prototyping"
relatedTools:
  - title: "Figma"
    href: "/tools/figma/"
  - title: "Google AI Studio"
    href: "/tools/google-ai-studio/"
  - title: "Playwright"
    href: "/tools/playwright/"
---
# Webdesign im Umbruch

Seit Herbst 2026 lässt sich eine scrollende Reportage leichter im Browser entwerfen. Am 27. Oktober schaltete Firefox 159 Animationen frei, deren Verlauf an die Scrollposition gekoppelt ist. Damit unterstützen die großen Browser-Engines diese Technik in aktuellen Versionen. Wer eine Seite gestaltet, kann früher sehen, wie sie sich beim Lesen verhält. [Versionshinweise zu Firefox 159](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/159)

Für kleine Webteams verschiebt sich damit eine Entscheidung. Eine Redakteurin kann an einer funktionierenden Seite beurteilen, ob eine Illustration beim Scrollen einen Zusammenhang erklärt oder vom Absatz ablenkt. Welche Arbeit ist seit diesem Herbst wirklich schneller geworden, und woran erkennt das Team, dass der Entwurf fertig ist?

## Der Entwurf lässt sich bedienen

Am 15. Oktober startete [Figma](/tools/figma/) die offene Beta seiner Code Layers. Teams können damit interaktive Prototypen mit laufendem Code auf der gemeinsamen Arbeitsfläche ausprobieren. Mit der ebenfalls angekündigten offenen Beta von Specs begann Figma, schriftliche Anforderungen und Entwurfsentscheidungen näher an diese Prototypen zu holen. [Figmas Ankündigung vom 15. Oktober](https://www.figma.com/blog/build-by-design/)

Im November zeigte Figma dafür eine Adressauswahl in einer fiktiven App. Auf derselben Arbeitsfläche lagen eine Suche, eine Kartenauswahl und eine Liste gespeicherter Adressen. Ein Team kann an so einem Beispiel eine konkrete Frage stellen: Kommt jemand auch mit einer unvollständigen Adresse ans Ziel? Dafür braucht der Entwurf passende Daten und einen sichtbaren Zustand für den Fall, dass die Suche leer bleibt. Drei hübsche Ansichten helfen bei dieser Entscheidung erst, wenn sich der Ablauf ausprobieren lässt. [Figmas Workflow Lab](https://www.figma.com/blog/workflow-lab-build-with-code-on-the-canvas-using-the-figma-agent-and-code-layers/)

## Was der Browser jetzt übernimmt

Schon im September wurde die CSS-Funktion `progress()` durch die Unterstützung in Firefox 155 als Baseline Newly available eingestuft. Sie liefert einen Fortschrittswert innerhalb eines vorgegebenen Bereichs. Im Oktober erreichten auch scrollgesteuerte Animationen diesen Status. Hier kann der Browser die Bewegung eines Bildes an den Scrollweg koppeln. So lässt sich etwa zeigen, wie zwei Bildschichten zusammengehören, während der Text davor im gewohnten Tempo weiterläuft. [Webplattform im September](https://web.dev/blog/web-platform-09-2026?hl=en) · [Webplattform im Oktober](https://web.dev/blog/web-platform-10-2026)

Hier trennt sich der schnelle Entwurf von der fertigen Seite. Baseline beschreibt die Verfügbarkeit einer Funktion in den abgedeckten Browsern. Ob der Text auf einem schmalen Telefon genug Platz hat, ob ein älteres Gerät die Bilder flüssig darstellt und ob jemand Bewegung reduziert hat, muss das Team an der Seite selbst prüfen. [Was Baseline abdeckt](https://web.dev/baseline) · [Bewegungseinstellung im Browser](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)

## Aus einem Bild werden Ebenen

Am 8. Dezember kam ein weiterer Baustein hinzu. Google stellte [Nano Banana 3](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/) mit transparenten Hintergründen und Funktionen zur Bearbeitung einzelner Bildelemente vor. Für eine Reportage kann das Team etwa vor einer fotografischen Kulisse zwei freigestellte Teile platzieren. Bewegt sich die nähere Ebene stärker als die Kulisse, entsteht räumliche Tiefe aus flachen Bildern. In [Google AI Studio](/tools/google-ai-studio/) lässt sich die Ausgabe mit transparentem Hintergrund ausprobieren.

Bei einer solchen Szene entscheidet der Bildausschnitt mit. Der Gestalter prüft den letzten Satz eines Abschnitts dort, wo die Szene auf einem kurzen Laptopbildschirm am weitesten verschoben ist. Schneidet eine helle Kante durch die Buchstaben, rückt das Bild aus dem Textbereich. Beim ersten Seitenaufruf reicht die Einstiegsillustration. Die Bilder späterer Kapitel können nachladen, wenn sie sich dem sichtbaren Bereich nähern.

## Die Abnahme beginnt im Stillstand

Für die Freigabe gehen Redaktion und Frontend denselben Artikel zuerst mit reduzierter Bewegung durch. Auf einem schmalen Gerät müssen alle Absätze, Links und Handlungen in derselben Reihenfolge erreichbar sein. Anschließend prüfen sie die bewegte Fassung vorwärts und rückwärts. Mit [Playwright](/tools/playwright/) lässt sich dieser Ablauf bei festgelegten Bildschirmgrößen wiederholen. Text und Bilder dürfen weder überlappen noch beim Kapitelwechsel springen. Im Netzwerkprotokoll sehen sie nach, welche Dateien vor dem ersten Absatz geladen werden.

Danach bleibt eine Frage für jeden Effekt: Was versteht man an dieser Stelle durch Bewegung leichter? Zeigt sie etwa, welches Teil vor einem anderen liegt, hat sie eine Aufgabe. Kann das Team die Frage erst nach mehreren Erklärungen beantworten, veröffentlicht es den statischen Ausschnitt. So wird aus dem Tempogewinn des Herbstes Zeit für die Entscheidungen, die Leser tatsächlich bemerken.
