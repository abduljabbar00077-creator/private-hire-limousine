(() => {
  const form = document.querySelector('#enquiry form');
  if (!form) return;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const target = new URL(document.querySelector('#direct-chat').href);
    const lines = [form.dataset.intro, ''];
    for (const [label, value] of new FormData(form)) {
      if (value.trim()) lines.push(label + ': ' + value.trim());
    }
    if (window.phlEnquirySource) lines.push('', window.phlEnquirySource.suffix);
    target.searchParams.set('text', lines.join('\n'));
    location.assign(target.href);
  });
  form.hidden = false;
})();
