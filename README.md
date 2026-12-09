# Feline havoc

Day 9 of Advent of AI Slop. Claw ornaments off a Sierpiński Christmas tree before the humans get home. Four levels each give you 30 seconds. The first strike starts the game. Clear the colored ornaments and snip every dark cord, then strike the glowing Ophanim to shatter it. Each cleared tree restores one missing heart. Glass and live cables each cost one of your seven lives.

[Play Feline havoc](https://p.migdal.pl/advent-of-slop-09-feline-havoc/)

## Sources

The [Advent of AI Slop](https://advent-of-slop.quesma.com) supplied the prompt. The game draws its own SVG artwork, synthesizes audio with Web Audio and uses the browser’s speech synthesis for the Ophanim.

## How it was made

Built in TypeScript with Codex using GPT-6.2 Astra. An exact token count was unavailable. Playtested in Chrome with desktop and mobile viewport sizes.

## Local development

Run `pnpm install`, then `pnpm dev`. Run `pnpm build` for the production bundle.
