const screenApp = document.getElementById("screenApp");
const projectSection = document.getElementById("projectsSection");

if (projectSection) {
  const projectFilters = Array.from(projectSection.querySelectorAll<HTMLButtonElement>("[data-project-filter]"));
  const projectCards = Array.from(projectSection.querySelectorAll<HTMLElement>("[data-project-category]"));

  function filterProjects(category: string | undefined): void {
    if (!category) return;
    projectFilters.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.projectFilter === category));
    });
    projectCards.forEach((card) => {
      card.hidden = card.dataset.projectCategory !== category;
    });
  }

  projectSection.addEventListener("click", (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>("[data-project-filter]");
    if (button && projectSection.contains(button)) {
      filterProjects(button.dataset.projectFilter);
    }
  });

  const selectedFilter = projectFilters.find((button) => button.getAttribute("aria-pressed") === "true");
  filterProjects(selectedFilter?.dataset.projectFilter || "apps");
}

if (screenApp) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const screenContent = screenApp.querySelector<HTMLElement>("#screenContent");

  if (screenContent) {
    screenApp.querySelectorAll<HTMLButtonElement>("[data-screen-scroll]").forEach((button) => {
      button.addEventListener("click", () => {
        const direction = button.dataset.screenScroll === "down" ? 1 : -1;
        screenContent.scrollBy({
          top: direction * Math.max(160, screenContent.clientHeight * 0.72),
          behavior: reducedMotion ? "auto" : "smooth"
        });
      });
    });
  }

  const revealItems = document.querySelectorAll<HTMLElement>("[data-reveal]");
  if (!reducedMotion && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        entry.target.classList.remove("reveal-pending");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });

    revealItems.forEach((item) => {
      item.classList.add("reveal-pending");
      revealObserver.observe(item);
    });
  }

  if (!reducedMotion && "IntersectionObserver" in window) {
    const experienceCards = document.querySelectorAll<HTMLElement>(".experience-card");
    const cardText = new Map<Element, Array<{ element: HTMLElement; output: HTMLSpanElement; text: string }>>();
    const textSelector = ".experience-card-head h3, .experience-role, .experience-meta span, .experience-card h4, .experience-card li";

    experienceCards.forEach((card) => {
      const blocks: Array<{ element: HTMLElement; output: HTMLSpanElement; text: string }> = [];
      card.querySelectorAll<HTMLElement>(textSelector).forEach((element) => {
        const text = element.textContent?.trim() || "";
        if (!text) return;

        const accessibleText = document.createElement("span");
        accessibleText.className = "experience-typewriter-accessible";
        accessibleText.textContent = text;

        const output = document.createElement("span");
        output.className = "experience-typewriter-output";
        output.setAttribute("aria-hidden", "true");

        element.replaceChildren(accessibleText, output);
        element.classList.add("experience-typewriter-pending");
        blocks.push({ element, output, text });
      });
      cardText.set(card, blocks);
    });

    const experienceObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);

        const blocks = cardText.get(entry.target);
        if (!blocks) return;
        let blockIndex = 0;

        function typeNextBlock(): void {
          const block = blocks[blockIndex++];
          if (!block) return;

          block.element.classList.remove("experience-typewriter-pending");
          let characterIndex = 0;

          function typeNextCharacter(): void {
            if (characterIndex >= block.text.length) {
              block.output.classList.remove("is-typing");
              window.setTimeout(typeNextBlock, 65);
              return;
            }

            characterIndex++;
            block.output.textContent = block.text.slice(0, characterIndex);
            block.output.classList.add("is-typing");
            const character = block.text.charAt(characterIndex - 1);
            window.setTimeout(typeNextCharacter, /[.,;:!?]/.test(character) ? 42 : 10);
          }

          typeNextCharacter();
        }

        typeNextBlock();
      });
    }, { threshold: 0.16 });

    experienceCards.forEach((card) => experienceObserver.observe(card));
  }

  if (!reducedMotion) {
    const homePanel = screenApp.querySelector<HTMLElement>('[data-screen-panel="0"]');
    if (homePanel) {
      let hasTypedHomePanel = false;
      function typeHomePanel(): void {
        if (hasTypedHomePanel) return;
        hasTypedHomePanel = true;

        const preservedElements = Array.from(homePanel.querySelectorAll<HTMLElement>("h1,h2,p,li,button,a,.home-stat")).map((element) => {
          const bounds = element.getBoundingClientRect();
          const originalStyles = { element, minHeight: element.style.minHeight, minWidth: element.style.minWidth };
          if (bounds.height > 0) element.style.minHeight = `${bounds.height}px`;
          if (element.tagName === "A" && bounds.width > 0) element.style.minWidth = `${bounds.width}px`;
          return originalStyles;
        });

        const textNodes: Text[] = [];
        const walker = document.createTreeWalker(homePanel, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const node = walker.currentNode as Text;
          const parent = node.parentElement;
          if (node.textContent?.trim() && parent && !parent.closest('[aria-hidden="true"]')) {
            textNodes.push(node);
          }
        }

        const blocks = textNodes.map((node) => {
          const text = node.textContent || "";
          const accessibleText = document.createElement("span");
          accessibleText.className = "screen-typewriter-accessible";
          accessibleText.textContent = text;

          const output = document.createElement("span");
          output.className = "screen-typewriter-output";
          output.setAttribute("aria-hidden", "true");

          const wrapper = document.createElement("span");
          wrapper.className = "screen-typewriter-wrapper";
          wrapper.append(accessibleText, output);
          node.parentNode?.replaceChild(wrapper, node);
          return { output, wrapper, text };
        });

        let blockIndex = 0;

        function restoreHomePanel(): void {
          blocks.forEach((block) => {
            block.wrapper.parentNode?.replaceChild(document.createTextNode(block.text), block.wrapper);
          });
          preservedElements.forEach(({ element, minHeight, minWidth }) => {
            element.style.minHeight = minHeight;
            element.style.minWidth = minWidth;
          });
        }

        function typeNextBlock(): void {
          const block = blocks[blockIndex++];
          if (!block) {
            restoreHomePanel();
            return;
          }
          let characterIndex = 0;

          function typeNextCharacter(): void {
            if (characterIndex >= block.text.length) {
              block.output.classList.remove("is-typing");
              window.setTimeout(typeNextBlock, 55);
              return;
            }

            characterIndex++;
            block.output.textContent = block.text.slice(0, characterIndex);
            block.output.classList.add("is-typing");
            const character = block.text.charAt(characterIndex - 1);
            window.setTimeout(typeNextCharacter, /[.,;:!?]/.test(character) ? 42 : 10);
          }

          typeNextCharacter();
        }

        typeNextBlock();
      }

      screenApp.addEventListener("portfolio:panelshown", (event) => {
        if (event instanceof CustomEvent && event.detail === 0) typeHomePanel();
      });
    }
  }

  function navigateTo(index: number): void {
    const panelCount = screenApp.querySelectorAll("[data-screen-panel]").length;
    if (!Number.isInteger(index) || index < 0 || index >= panelCount) return;
    screenApp.dispatchEvent(new CustomEvent<number>("portfolio:navigate", { detail: index }));
  }

  screenApp.querySelectorAll<HTMLButtonElement>("[data-screen-target]").forEach((button) => {
    button.addEventListener("click", () => {
      navigateTo(Number(button.dataset.screenTarget));
    });
  });

  screenApp.querySelectorAll<HTMLButtonElement>("[data-panel-link]").forEach((button) => {
    button.addEventListener("click", () => {
      navigateTo(Number(button.dataset.panelLink));
    });
  });

  const downloadResume = screenApp.querySelector<HTMLButtonElement>("#downloadResume");
  const resumeStatus = screenApp.querySelector<HTMLElement>("#resumeStatus");
  if (downloadResume) {
    downloadResume.addEventListener("click", () => {
      const resume = document.getElementById("resumeText")?.textContent;
      if (!resume) return;

      try {
        const file = new Blob([resume], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = url;
        link.download = "Arun_Kumar_M_Resume.txt";
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        if (resumeStatus) {
          resumeStatus.textContent = "Resume downloaded.";
        }
      } catch (error: unknown) {
        if (resumeStatus) resumeStatus.textContent = "The resume could not be downloaded in this browser.";
        console.error("Could not create the resume download.", error);
      }
    });
  }

  if (!reducedMotion) {
    screenApp.querySelectorAll<HTMLElement>(".skill-card").forEach((card) => {
      card.addEventListener("pointermove", (event: PointerEvent) => {
        if (event.pointerType === "touch") return;

        const bounds = card.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width;
        const y = (event.clientY - bounds.top) / bounds.height;
        const rotateY = (x - 0.5) * 10;
        const rotateX = (0.5 - y) * 10;

        card.style.setProperty("--tilt-x", `${rotateX.toFixed(2)}deg`);
        card.style.setProperty("--tilt-y", `${rotateY.toFixed(2)}deg`);
      });

      const resetTilt = (): void => {
        card.style.setProperty("--tilt-x", "0deg");
        card.style.setProperty("--tilt-y", "0deg");
      };

      card.addEventListener("pointerleave", resetTilt);
      card.addEventListener("pointercancel", resetTilt);
    });
  }

  function setupMobileBadgeShake(): void {
    const mobileBadge = document.querySelector<HTMLElement>(".m-badge .badge");
    const mobileBadgeCard = document.querySelector<HTMLElement>(".m-badge .card");
    if (!mobileBadge || !mobileBadgeCard) return;

    mobileBadgeCard.setAttribute("role", "button");
    mobileBadgeCard.setAttribute("tabindex", "0");
    mobileBadgeCard.setAttribute("aria-label", "Shake Arun Kumar M's ID card");

    let shakeAnimation: Animation | null = null;
    const shake = (): void => {
      if (reducedMotion) return;
      if (shakeAnimation) shakeAnimation.cancel();
      shakeAnimation = mobileBadge.animate(
        [
          { transform: "rotate(0deg)" },
          { transform: "rotate(-6deg)", offset: 0.25 },
          { transform: "rotate(5deg)", offset: 0.55 },
          { transform: "rotate(-3deg)", offset: 0.8 },
          { transform: "rotate(0deg)" }
        ],
        { duration: 950, easing: "ease-out", composite: "add" }
      );
    };

    mobileBadgeCard.addEventListener("pointerdown", (event: PointerEvent) => {
      if (event.pointerType === "touch") shake();
    });
    mobileBadgeCard.addEventListener("keydown", (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        shake();
      }
    });
  }

  if (document.readyState === "loading" || document.readyState === "interactive") {
    document.addEventListener("DOMContentLoaded", setupMobileBadgeShake, { once: true });
  } else {
    setupMobileBadgeShake();
  }
}

const enquiryForm = document.querySelector<HTMLFormElement>("#enquiryForm");
if (enquiryForm) {
  const enquiryStatus = document.querySelector<HTMLElement>("#enquiryStatus");
  enquiryForm.addEventListener("submit", (event: SubmitEvent) => {
    event.preventDefault();
    const formData = new FormData(enquiryForm);
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const subject = String(formData.get("subject") || "").trim();
    const message = String(formData.get("message") || "").trim();
    const body = `Name: ${name}\nEmail: ${email}\n\n${message}`;

    if (enquiryStatus) enquiryStatus.textContent = "Opening your email app with the enquiry details.";
    window.location.href = `mailto:arunaakash114@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}
