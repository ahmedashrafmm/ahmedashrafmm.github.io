# Ahmed Ashraf: portfolio

My machine learning projects, in a 3D cavern world you can explore or play.

**Live site:** https://ahmedashrafmm.github.io

Six projects each have a cavern and a slug. Press **Play** and Shifo loads the slug into his blaster; every crystal you break reveals something about the project. All the project details are also on the normal page.

## How it is built

- Plain HTML and CSS, with [three.js](https://threejs.org) (MIT, see `three-LICENSE.txt`) for the 3D
- `src/` holds the source. It is packed into `index.html`, so the page has no build step to host
- To rebuild after editing `src/`: `npm i esbuild three@0.188.0 && node src/pack.mjs`

Fonts: Barlow and Changa One, both under the SIL Open Font License.
