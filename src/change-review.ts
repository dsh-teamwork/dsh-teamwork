/** Include the surrounding words so a price change shows the price, not just one digit. */
export function changeReview(before: string, after: string, complete = false) {
  let start = 0, end = 0;
  while (start < before.length && before[start] === after[start]) start++;
  while (end < Math.min(before.length, after.length) - start && before.at(-1 - end) === after.at(-1 - end)) end++;
  start = Math.max(0, start - 96);
  end = Math.max(0, end - 96);
  const line = (text: string, sign: string) => {
    const span = text.slice(start, text.length - end);
    return `${sign} ${JSON.stringify(!complete && span.length > 1800 ? `${span.slice(0, 900)}… [${span.length - 1800}] …${span.slice(-900)}` : span)}`;
  };
  return `${line(before, '-')}\n${line(after, '+')}`;
}
