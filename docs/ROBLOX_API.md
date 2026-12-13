# Roblox public endpoints used

Verified with real calls on 2026-12-13 (about 1 request/second, `User-Agent: roblox-trends-student-project/0.1 (TCSS490 coursework)`, no auth).
These are undocumented and may change. No 429 was seen during verification.

## 1. Explore sorts (list of sorts)
`GET https://apis.roblox.com/explore-api/v1/get-sorts?sessionId=<uuid4>&device=computer&country=all`
-> 200 `{ header, sorts[], nextSortsPageToken }`.
- First page: `filters_v5` (`contentType: "Filters"`, **no games**, skip), then `top-trending` (97 games), `up-and-coming` (96), `top-playing-now` (97), `fun-with-friends` (97), `top-revisited` (90).
- `nextSortsPageToken` is base64 JSON like `{"start":6,"count":6,"session_id":...,"device":"computer","country":"all","page_config_name":...}`.
  **Query parameter name is `sortsPageToken`** (verified: passing it returns the next page): `top-earning` (93 games), `top-paid-access` (74), `top-rated` (98), `most-popular` (98), `music-top-100` (contentType `Songs`, 0 games), `trending-music-experiences` (20). `top-earning` is only a ranking; it carries no revenue numbers and is not used.
- Sort fields: `contentType, gameSetTypeId (23), gameSetTargetId, primarySortId, secondarySortId, id, sortId, appliedFilters, sortDisplayName, subtitle?, topicLayoutData, treatmentType, games[]`.

## 2. Sort content (what the collector uses)
`GET https://apis.roblox.com/explore-api/v1/get-sort-content?sessionId=<uuid>&sortId=top-playing-now&device=computer&country=all`
-> 200, one sort object with `games[]` in rank order (97 entries seen). Game entry:
```json
{"universeId":10776692342,"rootPlaceId":134649509355224,"name":"Snipe For Animals","playerCount":161830,
 "totalUpVotes":158892,"totalDownVotes":6791,"isSponsored":false,"nativeAdData":"","minimumAge":0,
 "ageRecommendationDisplayName":"Maturity: Mild","contentMaturity":"mild","genreL1":"Simulation"}
```
Filter out `isSponsored: true` entries.

## 3. Game details
`GET https://games.roblox.com/v1/games?universeIds=a,b,c` -> `{data: [...]}` (order is NOT the input order). Fields used: `id, rootPlaceId, name, playing, visits, favoritedCount, genre, genre_l1, creator{id,name,type,hasVerifiedBadge}, created, updated, maxPlayers`. Also present: `description`, `genre_l2`, `price`, `canonicalUrlPath`, etc.
**Batch limit: 50 ids worked, 55 (and 60, 75, 99, 100) returned HTTP 400 `{"errors":[{"code":9,"message":"Too many universe IDs were requested."}]}`.** The collector uses 50. (Exact limit between 51 and 54 was not pinned down.)

## 4. Votes
`GET https://games.roblox.com/v1/games/votes?universeIds=...` -> `{data:[{id,upVotes,downVotes}]}`. 100 ids returned 200.

## 5. Icons
`GET https://thumbnails.roblox.com/v1/games/icons?universeIds=...&size=150x150&format=Png&returnPolicy=PlaceHolder` -> `{data:[{targetId,state,imageUrl,version}]}`. 100 ids returned 200. Use only `state == "Completed"`. Images are served from `tr.rbxcdn.com`.

## Not available
Revenue, earnings, Robux spend. Do not show or estimate them.

## Cost per run
3 sort calls + ceil(208/50)=5 detail calls + 3 vote calls + 3 icon calls, about 14 requests, about 15 seconds at 1 req/sec.
