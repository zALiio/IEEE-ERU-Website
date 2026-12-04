export const parseEventReport = (report = '') => {
  const blocks = [];
  let bullets = [];
  let facts = [];

  const flushBullets = () => {
    if (bullets.length) {
      blocks.push({ type: 'list', items: bullets });
      bullets = [];
    }
  };

  const flushFacts = () => {
    if (facts.length) {
      blocks.push({ type: 'facts', items: facts });
      facts = [];
    }
  };

  report.split(/\r?\n/).forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) {
      flushBullets();
      return;
    }

    const bullet = line.match(/^[-*•]\s+(.+)$/);
    if (bullet) {
      flushFacts();
      bullets.push(bullet[1]);
      return;
    }

    flushBullets();
    const fact = line.match(/^([^:]{2,40}):\s+(.+)$/);
    if (fact) {
      facts.push({ label: fact[1], value: fact[2] });
      return;
    }

    flushFacts();
    if (/^[^:]{1,80}:$/.test(line)) {
      blocks.push({ type: 'heading', text: line.slice(0, -1) });
    } else {
      blocks.push({ type: 'paragraph', text: line });
    }
  });

  flushBullets();
  flushFacts();
  return blocks;
};

export const serializeEventReport = (blocks = []) => blocks
  .map((block) => {
    if (block.type === 'facts') {
      return block.items
        .map(({ label, value }) => `${label.trim()}: ${value.trim()}`)
        .join('\n');
    }

    if (block.type === 'heading') {
      return `${block.text.trim().replace(/:\s*$/, '')}:`;
    }

    if (block.type === 'list') {
      return block.items.map((item) => `- ${item.trim()}`).join('\n');
    }

    if (block.type === 'paragraph') {
      return block.text.trim();
    }

    return '';
  })
  .filter(Boolean)
  .join('\n\n');
