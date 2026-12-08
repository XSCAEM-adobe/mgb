let eager;
let lazy;

const isEnabled = document.head.querySelector(
  '[name^="experiment"],[name^="campaign-"],[name^="audience-"],'
  + '[property^="campaign:"],[property^="audience:"]',
)
  || [...document.querySelectorAll('.section-metadata div')]
    .some((element) => /Experiment|Campaign|Audience/i.test(element.textContent));

if (isEnabled) {
  // eslint-disable-next-line import/no-relative-packages
  const experimentation = await import('../plugins/experimentation/src/index.js');
  eager = experimentation.loadEager;
  lazy = experimentation.loadLazy;
}

export const runExperimentation = eager;
export const runExperimentationLazy = lazy;
