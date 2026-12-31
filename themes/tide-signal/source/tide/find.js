// The generator and the browser use the same text boundaries and literal matching.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TideFind = factory();
})(this, () => {
  'use strict';
  const fold = text => text.normalize('NFKC').toLowerCase();
  const query = input => {
    const phrase = fold(input.trim().slice(0, 100));
    return {phrase, words: [...new Set(phrase.split(/\s+/).filter(Boolean))]};
  };

  // Walk blocks in reading order. Ignore Hexo's line numbers, copy buttons and hidden metadata.
  function passages(container) {
    const results = [];
    function add(node, code = false) {
      const text = node.textContent.trim();
      if (text) results.push({node, text, code});
    }
    function visit(node) {
      if (node.nodeType === 3) return add(node);
      if (node.nodeType !== 1 || node.matches('script,style,template,noscript,[hidden]:not(.part),.headerlink')) return;
      if (node.matches('figure.highlight')) {
        for (const line of node.querySelectorAll('td.code pre > .line, :scope > pre code > .line')) add(line, true);
      } else if (node.matches('pre')) add(node, true);
      else if (node.matches('h1,h2,h3,h4,h5,h6,p,th,td,dt,figcaption') ||
               !node.querySelector('pre,figure,p,ul,ol,li,div,blockquote,table,h2,h3,dt,dd,hr,section,td,th')) add(node);
      else for (const child of node.childNodes) visit(child);
    }
    for (const child of container.childNodes) visit(child);
    return results;
  }

  function ranges(text, terms) {
    const normalized = fold(text);
    const needles = normalized.includes(terms.phrase) ? [terms.phrase] : terms.words;
    const spans = [];
    for (const needle of needles) {
      if (!needle) continue;
      for (let pos = normalized.indexOf(needle); pos >= 0; pos = normalized.indexOf(needle, pos + needle.length)) {
        spans.push([pos, pos + needle.length]);
      }
    }
    // Full-width punctuation folds to one character. Map expanding characters back to the source too.
    if (spans.length && normalized.length !== text.length) {
      const map = [];
      for (let start = 0; start < text.length;) {
        const ch = String.fromCodePoint(text.codePointAt(start));
        for (let j = 0; j < fold(ch).length; j++) map.push(start);
        start += ch.length;
      }
      map.push(text.length);
      for (const span of spans) {
        span[0] = map[span[0]];
        span[1] = map[span[1]] || text.length;
      }
    }
    const merged = [];
    for (const span of spans.sort((a, b) => a[0] - b[0])) {
      const prev = merged[merged.length - 1];
      if (prev && span[0] <= prev[1]) prev[1] = Math.max(prev[1], span[1]);
      else merged.push(span);
    }
    return merged;
  }

  // Preserve punctuation in code such as never(), .class, @Param and C++.
  function relevance(text, code, terms) {
    const value = fold(text);
    const count = terms.words.filter(word => value.includes(word)).length;
    if (!count) return 0;
    return count * 4 + (value.includes(terms.phrase) ? 2 : 0) + (code ? 1 : 0);
  }
  function match(post, parts, terms) {
    const title = fold(post.title + '\n' + post.short);
    const key = fold(post.keys + '\n' + post.tags.join(' '));
    const info = fold(post.meta);
    const includes = (text, word) => text.includes(word) ||
      (/\d/.test(word) && text.replace(/[\s./-]/g, '').includes(word.replace(/[\s./-]/g, '')));
    const buckets = [title, key, info];
    const missing = terms.words.filter(word => !buckets.some(value => includes(value, word)));
    const hits = [];
    for (const [position,part] of (parts || []).entries()) {
      const content = fold([part.title, ...part.lines].join('\n'));
      if (!missing.every(word => content.includes(word)) || !terms.words.some(word => content.includes(word))) continue;
      let best = {score: 0, text: '', code: false};
      for (const line of [part.title, ...part.lines]) {
        const code = Array.isArray(line);
        const text = code ? line[0] : line;
        const score = relevance(text, code, terms);
        if (score > best.score) best = {text, score, code};
      }
      if (best.score) hits.push({...best, id: part.id, title: part.title, number: position + 1});
    }
    if (missing.length && !hits.length) return null;
    const priority = buckets.findIndex(value => terms.words.every(word => includes(value, word)));
    const score = priority < 0 ? (missing.length ? 0 : 1) : 4 - priority;
    const primary = hits.reduce((a, b) => !a || b.score > a.score ? b : a, null);
    return {post, hits, primary, score};
  }
  return {query, passages, ranges, relevance, match};
});
