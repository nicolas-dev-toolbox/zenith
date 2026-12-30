/* Reporting a problem: what the page knows of the phone is filled in, the user reads it and sends it. Never a position, a registration or a key. */
import { escapeHtml, native } from './base.js';
import { cfg } from './config.js';
import { actionRow } from './settings-rows.js';

const ISSUES = 'https://github.com/nicolas-dev-toolbox/zenith/issues/new?';

function version() {
  try {
    return JSON.parse(native.updateState()).v || '';
  } catch (e) {
    return '';
  }
}

/* "Android 15, SM-S918B", read in the name that the browser of the app gives. */
export function phoneName(agent) {
  if (native.ios) return 'iPhone, iOS ' + ((/OS (\d+[_\d]*)/.exec(agent) || [])[1] || '?').replace(/_/g, '.');
  const [, system, model] = /Android ([\d.]+);\s*([^;)]+?)(?: Build|\)|;)/.exec(agent) || [];
  return system ? `Android ${system}, ${model}` : 'Unknown phone';
}

/* What helps to understand, in English like the project: whoever reads it is not the user. */
function facts() {
  const health = JSON.parse(native.health()),
    refused = Object.keys({ notif: 1, battery: 1, always: 1 }).filter((k) => !health[k]),
    names = { notif: 'notifications', battery: 'battery', always: 'location all the time' };
  return [
    'Zénith ' + version(),
    phoneName(navigator.userAgent),
    'Language ' + LG + ', theme ' + cfg.theme,
    'Watch when closed: ' + (cfg.collect || cfg.alerts ? 'on' : 'off'),
    'Not allowed: ' + (refused.map((k) => names[k]).join(', ') || 'nothing'),
    Col.count('t') + ' models, ' + Col.count('v') + ' aircraft met',
  ];
}

const address = (fields) => ISSUES + new URLSearchParams(fields);

export function reportPage() {
  return (
    '<p class="txt0">Something is stuck, missing or wrong? These lines go with your message, nothing else. No position, no list of passes.</p>' +
    `<div class="bx rpt">${facts()
      .map((f) => `<p>${escapeHtml(f)}</p>`)
      .join('')}</div>` +
    '<div class="bx grl">' +
    actionRow('rpm', 'Send a message', 'By email, text or any app') +
    actionRow('rpg', 'Something does not work', 'On GitHub, with an account') +
    actionRow('rpi', 'Wrong picture or 3D model', 'On GitHub, with an account') +
    actionRow('rpd', 'Suggest an idea', 'On GitHub, with an account') +
    '</div>'
  );
}

export function reportClicks(onClick) {
  const known = () => facts().join('\n');
  onClick('rpm', () => native.shareText(TD('What happened:') + '\n\n\n' + known()));
  onClick('rpg', () =>
    native.open(
      address({
        template: 'problem.yml',
        version: version(),
        phone: phoneName(navigator.userAgent),
        facts: known(),
      }),
    ),
  );
  onClick('rpi', () => native.open(address({ template: 'picture.yml', version: version() })));
  onClick('rpd', () => native.open(address({ template: 'idea.yml' })));
}
