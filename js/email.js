// Shows the contact email (partials/email.liquid) when a visitor clicks the button. Until then the page
// has only the scrambled form (the "scramble" filter in eleventy.config.js), so bots that read pages,
// or run them without a real click, don't find an address. No outside service: it works in China too.
(() => {
  // Hex; the first byte is the key, the rest the address backwards, each byte XORed with key + position.
  const unscramble = (hex) => {
    const [key, ...bytes] = hex.match(/../g).map((h) => parseInt(h, 16));
    return String.fromCharCode(...bytes.map((b, i) => b ^ ((key + i * 7) & 255)).reverse());
  };

  for (const box of document.querySelectorAll("[data-email]")) {
    box.querySelector("[data-email-show]").addEventListener("click", (e) => {
      if (!e.isTrusted) return; // a script's click, not a person's
      const address = unscramble(box.dataset.email);

      const link = document.createElement("a");
      link.href = `mailto:${address}`;
      link.textContent = address;

      const copy = document.createElement("button");
      copy.type = "button";
      copy.textContent = box.dataset.copy;
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(address);
          copy.textContent = box.dataset.copied;
          setTimeout(() => (copy.textContent = box.dataset.copy), 2000);
        } catch {
          getSelection().selectAllChildren(link); // no clipboard access: select it, ready to copy
        }
      });

      box.replaceChildren(link, copy);
      link.focus({ preventScroll: true });
    });
  }
})();
