/** Include the surrounding words so a price change shows the price, not just one digit. */
export function changeReview(before, after) {
    let start = 0, end = 0;
    while (start < before.length && before[start] === after[start])
        start++;
    while (end < Math.min(before.length, after.length) - start && before.at(-1 - end) === after.at(-1 - end))
        end++;
    start = Math.max(0, start - 96);
    end = Math.max(0, end - 96);
    const excerpt = (text, sign) => {
        const span = text.slice(start, text.length - end);
        if (!span)
            return '';
        const short = span.length > 240 ? span.slice(0, 160) + ' … ' + span.slice(-80) : span;
        return sign + ' ' + short.replace(/\s+/g, ' ').trim();
    };
    const size = (text) => text ? text.split('\n').length : 0;
    return [`Lines: ${size(before)} → ${size(after)}`, excerpt(before, '-'), excerpt(after, '+')].filter(Boolean).join('\n');
}
//# sourceMappingURL=change-review.js.map