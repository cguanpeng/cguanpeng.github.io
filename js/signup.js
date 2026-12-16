// Mailing list box (partials/signup.liquid): sends the form to Kit without leaving the page and shows
// the answer. Kit then emails a confirmation link; after clicking it, people land on /subscribed/.
// Messages come from the form's data-* attributes (site.lang[code].signup in src/_data/site.js).
(() => {
  for (const form of document.querySelectorAll("[data-signup]")) {
    const status = form.parentElement.querySelector("[data-status]");
    const button = form.querySelector("button");
    const say = (text, state) => {
      status.textContent = text;
      status.dataset.state = state;
    };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = form.dataset;
      button.disabled = true;
      say(d.sending, "busy");
      try {
        const res = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        const answer = await res.json();
        if (answer.status === "success") {
          form.hidden = true;
          say(d.done, "done");
        } else {
          say(answer.errors?.fields?.includes("email_address") ? d.invalid : d.failed, "error");
        }
      } catch {
        say(d.failed, "error");
      }
      button.disabled = false;
    });
  }
})();
