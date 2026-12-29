# Engineering portfolio

A static website. GitHub hosts it for free and rebuilds it each time you save a change.

## Where it lives

The site is published at https://newtonary.github.io/engineering-portfolio/. The repository name sets that address, and the resume prints it, so keep the name.

Every change to the `main` branch republishes the site within a few minutes. The **Actions** tab shows progress under **Publish site**.

## Update it later

Edit files on github.com with the pencil button, or edit them on your computer and click **Commit** then **Push** in GitHub Desktop.
If something is misspelled or a link is broken, the build stops, the **Actions** tab says why, and the live site stays as it was.

| To change | Edit |
|---|---|
| Name, welcome text, email, LinkedIn, GitHub, resume | `src/data/profile.ts` |
| Jobs, education, competencies | `src/data/experience.ts` |
| Division names and descriptions | `src/data/divisions.ts` |
| A project | `src/content/work/<project>/index.md` or `index.mdx` |
| The numbers under Results on record | `src/components/Results.astro` |
| The About section | `src/data/about.ts` |
| Colours and typefaces | the first lines of `src/styles/global.css` |
| Solar model inputs | `src/data/solar-model.ts` |

An empty contact value shows as "To be added".

### Add a project

1. Copy `templates/new-project` into `src/content/work` and rename the folder, for example `drone-frame`.
2. Fill in the top block of `index.md`. The division page, the home page and the publications page pick it up.
   `entry` is its catalogue number: entry 3 in division 02 becomes 02.03. The build stops if two projects share a number. Do not renumber old projects.
   `summary` is the description people read before they click: what it is, the problem, the method.
3. Put its images in the same folder.

### Add a graphic

Charts are small files in `src/components/charts`. The Colgan 3407 graphics are in `src/components/safety`.
Change the numbers at the top of one file and only that graphic changes. A page uses a graphic by importing it, as `src/content/work/colgan-3407/index.mdx` does.

### Add a PDF

1. Put it in `public/documents`.
2. Add a line under `documents` in the project.
3. Optional: save an image of page one as `public/covers/<same name>.webp`. Without one, a plain tile is shown.

Remove student numbers from any PDF before you add it. Everything in this repository is public.

### Replace the resume

Save the new PDF over `public/documents/ata-ul-haye-ahmad-resume.pdf`, keeping the same name.

### Fill in a placeholder

Formula Electric and Partial Differential Equations are marked `status: planned`.
Write the page, then change the status to `complete`.

## Run it on your computer (optional)

Install [Node.js](https://nodejs.org) 22 or newer, then:

```
npm install
npm run dev
```

## Credits

- Coupe in the opening film and stills: [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) by Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Materials and lighting changed, logos removed. Keep the credit in the footer while the car is used.
- Photos on the Colgan 3407 page: flight deck by Doronenko (CC BY-SA 4.0) and N196WQ by Rudi Riet (CC BY-SA 2.0), from Wikimedia Commons, cropped and darkened. The edited versions keep the same licences.
- Photo on the TWA 800 page: N93119 by Eduard Marmet (CC BY-SA 3.0), from Wikimedia Commons, darkened. The edited version keeps the same licence.
- Photo on the Air France 447 page: F-GZCP by Hansueli Krapf (CC BY-SA 4.0), from Wikimedia Commons, darkened with muted color. The edited version keeps the same licence.
- Typefaces: Sofia Sans, Sofia Sans Extra Condensed and Newsreader, SIL Open Font License.
- Site is not affiliated with any car manufacturer.
