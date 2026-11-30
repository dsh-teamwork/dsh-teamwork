import { say } from './messages.js';

/** Keep the actionable pnpm failure in a panel toast without copying a whole build log into it. */
function diagnosticSummary(diagnostic: string): string {
  const text=diagnostic.replace(/\s+/g,' ').trim();
  return text.length<=600 ? text : `${text.slice(0,296)} … ${text.slice(-300)}`;
}

/** DSH separates a stable failure code from its diagnostic; show both when the host supplied the latter. */
export function installFailureMessage(result: {application:string;error?:{code:string;diagnostic?:string}}): string {
  const diagnostic=result.error?.diagnostic;
  return say('install.incomplete', {
    reason: result.error?.code ?? result.application,
    diagnostic: diagnostic?.trim() ? say('install.diagnostic',{diagnostic:diagnosticSummary(diagnostic)}) : '',
  });
}
