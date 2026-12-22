import { byId } from './dom.ts';

byId('build', HTMLParagraphElement).textContent = `Preview ${__COMMIT__}`;
