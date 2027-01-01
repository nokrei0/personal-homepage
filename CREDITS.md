# Photo Credits

개인 홈페이지 재설계용 사진 자산 (`assets/photos/`). 모든 사진은 핫링크 없이 로컬에 다운로드해 WebP로 최적화(긴 변 1600px 이하, 파일당 350KB 이하)한 사본이다. 캐릭터/사람이 등장하지 않는 풍경·오브제 사진만 골랐다.

| 파일 | 내용 | 작가 | 출처 | 라이선스 |
| --- | --- | --- | --- | --- |
| `assets/photos/nullpunkt.webp` | 노르웨이 로포텐 레이네의 겨울 항구, 눈 덮인 배와 산 | Theo Felten | https://www.pexels.com/photo/scenic-winter-harbor-in-reine-lofoten-33662044/ | Pexels License (https://www.pexels.com/license/) |
| `assets/photos/shilla.webp` | 밤에 금빛으로 조명된 서울 광화문 (하단 도로·붉은 차량 궤적을 잘라낸 크롭본) | 성두 홍 | https://www.pexels.com/photo/temple-behind-the-tall-wall-15118531/ | Pexels License (https://www.pexels.com/license/) |
| `assets/photos/ep74.webp` | 잿빛 콘크리트 도시 위로 번지는 주황 황혼 (도쿄 스카이라인) | Diana Nguyen | https://www.pexels.com/photo/tokyo-skyline-at-dusk-with-orange-hue-29531010/ | Pexels License (https://www.pexels.com/license/) |
| `assets/photos/playlist.webp` | 턴테이블 위에 놓인 헤드폰 | Erik Mclean | https://www.pexels.com/photo/modern-headphones-on-disc-of-dj-console-in-nightclub-6194264/ | Pexels License (https://www.pexels.com/license/) |
| `assets/photos/library.webp` | 오래된 도서관 내부, 층층이 쌓인 서가 | Thomas balabaud | https://www.pexels.com/photo/historic-library-interior-with-bookshelves-37340932/ | Pexels License (https://www.pexels.com/license/) |

## 비고

- Pexels License 사진은 출처 표기가 의무는 아니지만, 추적을 위해 작가와 원본 페이지를 기록한다.
- `shilla.webp`는 원본 하단의 도로와 붉은 차량 궤적을 잘라낸 크롭본이다.
- 모든 파일은 원본에서 긴 변 1600px 이하로 축소했고, 메타데이터는 WebP 변환 과정에서 제거됐다.

## 코드 자산 (v12)
- Color Thief 2.4.0 — lokesh/color-thief, MIT. `vendor/color-thief.umd.min.js`, 라이선스 `vendor/color-thief-LICENSE`.
  (v13에서 LIBRARY 색 칩 표시를 제거해 현재 화면에서는 쓰지 않는다.)
- Lucide 아이콘 — lucide-icons/lucide, ISC. 필요한 아이콘만 인라인 SVG로 사용, 라이선스 `vendor/lucide-LICENSE`.
- NumberFlow 0.6.2 — barvian/number-flow, MIT. `vendor/number-flow.mjs`(esbuild 번들), 라이선스 `vendor/number-flow-LICENSE.md`. PLAYLIST 트랙 번호 롤링에 사용.
