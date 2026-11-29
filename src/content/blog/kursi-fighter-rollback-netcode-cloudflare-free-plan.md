---
title: 'I Built an Online Fighting Game That Costs Nothing to Run'
slug: 'kursi-fighter-rollback-netcode-cloudflare-free-plan'
description: 'Kursi Fighter is a browser fighting game with peer-to-peer rollback netcode on Cloudflare’s Free plan. How the Fight, the netcode and Ranked Fights work.'
date: '2026-11-29'
published: true
tags: ['game-dev', 'typescript', 'webrtc', 'cloudflare', 'netcode', 'threejs']
series: 'system-design'
project: 'kursi-fighter'
---

[Kursi Fighter](https://kursi.anishshrestha.com) is a one-on-one fighting game that runs in the browser. The fighters are caricatures of Nepali politicians, and they fight for the kursi, the seat of power. You can play the computer offline, send a friend an invite link, or play a stranger for a Rating. It is built for a phone held sideways, and you don't need an account.

I made the first commit on 11 November. Eighteen days and 227 commits later it has three Fighters, four Arenas, online play and a Leaderboard. My whole budget for servers was zero rupees, and most of the design in this post comes from that number.

## What is in the game

There are three Fighters so far. Baalen raps into a mic with four speakers around him, and his Ultimate is a dozer he drives into you. KP Baa's Ultimate is a ship that crosses the Arena. Homie Gurung lobs a 20-litre water jar, and his Ultimate drops a cage on you so a policeman can whack you four times with a lathi.

The computer plays at four levels: Ward Member, Mayor, MP and Prime Minister. The Arenas are Basantapur, Singha Durbar, Maitighar and Janakpur. A Fight you play to its end pays you Votes, and Votes unlock new Fighters and Arenas (Janakpur is the first). You can only earn Votes. I don't sell them.

## The Fight knows nothing about the browser

On day one, before any networking existed, I made one decision that everything else depends on. The Fight is a simulation that advances in fixed steps, 60 a second. It counts all its time in frames. It lives in `src/sim/` and imports nothing from Three.js or the browser. It never reads a clock, and it never calls `Math.random`.

The whole thing moves forward through one function:

```ts
export function step(s: FightState, defs: Defs, inputs: readonly [number, number]): void;
```

`inputs` is one small number per player, with a bit for each button. `FightState` is plain data. Give two copies of the game the same inputs and they produce the same Fight, frame for frame, on any phone.

Hitboxes follow the same rule. They are numbers I wrote by hand in each Fighter's file, and the game never reads them from a 3D model or an animation. A model is only a picture of the Fight.

Online play for a fighting game only works if both devices agree on the Fight. If I had built the game around render-time deltas first, I would have had to rewrite the Fight logic to get there. So I did it first.

## Three.js, and why I dropped Phaser

My original brief said Phaser. Phaser is a 2D engine, and I wanted animated 3D models in a 3D Arena. To fake that in Phaser I would have had to render every animation of every Fighter into sprite sheets. Phaser's other big selling point is physics, and a fighter with health bars needs only box overlap checks.

So Three.js draws the picture on top of my own simulation, and the menus are plain HTML and CSS. `three` is the game's only runtime dependency.

## Why no server runs a Fight

Online play had to fit inside Cloudflare's Free plan. The simple design is to relay every input through a Durable Object. I did the arithmetic before writing any code.

A Durable Object on the Free plan gets 100,000 requests a day, and 20 incoming WebSocket messages count as one request. Two players sending 60 inputs a second for a 3-minute Fight make 21,600 messages, which is 1,080 requests. That is about 90 Fights a day, and then online play is off until midnight UTC.

So the two phones talk to each other directly over WebRTC and send only their inputs. Each one runs its own copy of the Fight. Cloudflare has three small jobs:

- One Durable Object per Fight introduces the two players. Then it hibernates with a connection to each still open. A hibernating object is not billed, and it can still see who drops out.
- If a direct connection fails, the games fall back to Cloudflare's TURN relay.
- D1 keeps players, Ratings and finished Fights.

In this shape roughly 33,000 Fights a day fit before any limit matters. If a limit is reached, online play stops, and the offline game keeps working because it is only static files.

I also looked at a long-running server on Railway. It has no CPU limit, but it needs a paid plan, an always-on database and its own TURN server, and every deploy would lose the rooms.

## Input delay lasted three days

The first netcode, on 20 November, was input delay. Each game waits for the other player's input before it steps a frame. It is the simplest thing that works.

On 23 November I played it on phones on mobile data. At a 200 ms round trip, a button and its move were 8 frames apart. You press Punch and your Fighter thinks about it first. Tuning does not help, because the delay is the round trip. I did not want to build Ranked Fights on that.

So I replaced it with rollback. Each game now keeps two Fights.

The confirmed Fight has been stepped only with inputs that both players really made. The drawn Fight is a copy of it, stepped on to the present. For the frames where the other player's input has not arrived yet, the game guesses: it repeats their last known input. When the real input arrives, the confirmed Fight steps on, and the game makes the drawn Fight again from it. A wrong guess is gone on the next frame.

This is where the plain-data `FightState` paid for itself. The game needs one copy of the state at the confirmed frame, and `structuredClone` makes it.

A few rules came with it:

- A wrong guess snaps. The next frame shows the corrected Fight with no blending.
- Sound and vibration come only from confirmed frames, so you never hear a hit that did not happen. They can arrive a few frames late.
- The result card and the result each game reports come from confirmed frames too. A knockout may be drawn on a guess, but the game never calls a winner on one.
- The drawn Fight is never more than 8 frames ahead of the confirmed one. At that cap the Fight waits.
- Your own input is still scheduled 1 to 3 frames ahead, chosen from the link's round trip. On a good link most guesses are never needed.

Every 60 frames the two games compare a checksum of the confirmed Fight. If the checksums differ, the two copies have drifted apart and the Fight ends.

I have not built clock balancing. If one game runs ahead of the other, it does all the guessing, reaches the cap first and waits there. That evens them out, coarsely. If phones show one player always eating more corrections, the game that is ahead will have to skip a frame now and then.

## Reloads and network changes

Phones do rude things to a connection. Two of them got their own names in the code.

A Repair is for a phone that changes network, wifi to mobile data or back, without reloading the page. The game joins its room again with a secret seat token, and the two games find new routes for the connection they already have. The Fight waits a few seconds and carries on.

A Rejoin is for a page that reloaded. The game that stayed holds its Fight for 20 seconds. When the other comes back, the game that stayed sends it both players' confirmed inputs since the Fight began. The reloaded game replays them through `src/sim/` and arrives at the same Fight.

It sends inputs and never the state, because I don't trust anything that comes from the other player's game. An input is a small number the game already checks. A full state would need every field checked by hand, and I would have to keep that check up to date with every change to `FightState`.

A Ranked Fight never carries on after a reload. The game that stayed could send inputs the other player never made, and both games would then agree on a false Fight. In ranked, a reload is a dropped connection, and you lose.

## Ranked Fights with no referee

No server watches a Fight, so who decides who won?

Both games do. Each reports the result when the Fight ends, and the server changes Ratings only if the two reports match. A mismatch counts for nobody. The Fight is deterministic, so a modified game cannot claim a win that the other player's game did not also reach. If you edit your copy to have infinite Health, you change only your own screen.

Ratings are Elo and start at 1000. The rest of the ranked rules are there because of what people do when they are losing:

- You lose if your inputs stop for ten seconds in one go, or 20 seconds in total. Otherwise you could quit a lost Fight for free, or freeze it whenever a hit is coming. Fighting games usually allow three to five seconds. I allow ten because on a phone a notification or a change of network stalls inputs for several seconds with no bad intent.
- Picks are hidden. Each game sends its pick to the room and never to the other game. The room shows both picks to both players at once, and from that moment leaving is a loss.
- A phone that loses its network closes nothing, and its socket can look open for a minute or more. So a ranked game pings its room every 2 seconds. Six seconds of silence means that player is gone.
- The same two players can meet again, but each Fight between them on one day counts for half the Rating change of the one before. Two friends trading wins gain very little.
- A Ranked Fight needs a Google sign-in. That keeps throwaway identities off the Leaderboard.

Input bots get past all of this, because their inputs are legal. I can't see them from results alone, and I have accepted that for now.

## Testing a game that needs two phones

I can't hold two phones every time I change the netcode, so the repo has tools that do it.

One of them plays an invite-link Fight end to end in two headless browsers through the real buttons: invite, pick, Fight, rematch, leave. Two browsers on one machine have no network delay, though. That check passing proves the code path and says nothing about whether a Fight is playable.

So a second tool, `bad-link`, plays a Fight over a link that is really bad. It uses Linux network namespaces and `netem` to add delay, jitter, packet loss and outages to real UDP, with no root. It can also change one browser's network address in the middle of a Fight, which is how I test a Repair. It prints the frames stepped each second.

That tool is how I caught rollback being slower than the thing it replaced. On a very slow link, my first version played 43 frames a second where input delay had played 50. The fix was to let the delay grow on links with a round trip past about 270 ms.

There are about 600 tests, most of them on the simulation and the Worker. A person still has to try each change on a phone on mobile data before I call it working.

## Things that went wrong

Baalen was far too strong. I have a script that plays two computer Opponents against each other for 100 Rounds, and Baalen beat KP Baa in 93 of them. Mirror Fights split near 50/50, so the cause was the Fighters. One part of it was easy to find: Baalen's Punch takes 12 frames and KP Baa's takes 30. After I made every attack cost Stamina and cut the dozer from three rams to one, Baalen wins about 73 of 100. That is better, and it is still not even.

Deploys broke matchmaking. Two games can play online only if they are on the same build, and the service worker gave a returning player the old build for one more visit. After every deploy, some players were paired, picked their Fighters, and only then saw that they were on different versions. Now an open game looks for a new build on the Home screen and reloads there. It never reloads during a Fight.

My audit on 24 November also found that pushing `main` went live without running a single test. The build command on Cloudflare only type-checked and built.

The art has limits I had to learn. The Fighter models are generated on Higgsfield and assembled by Blender scripts, and a chibi model with a huge head cannot do much. The rig has no finger bones, so the build cuts each hand off at the cuff and puts a fist there. Elbows crumple past a right angle. Buying animation clips without looking at their previews first cost me about 50 credits on clips I replaced. I opened Blender for the first time on 17 November so that I can fix these things by hand.

## What I don't know yet

I don't know how many Nepali mobile connections fail a direct peer-to-peer link and fall back to the relay. Carrier NAT is common here, and I have not measured it.

I also don't have many players. On 28 November I hid the unranked queue, because with so few people two queues split them into two empty rooms. So if you search for a Ranked Fight and nobody shows up, send a friend an invite link.

The game is at [kursi.anishshrestha.com](https://kursi.anishshrestha.com). It is satire, and no person or party in it endorses it.
