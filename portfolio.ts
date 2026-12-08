const screenApp = document.getElementById("screenApp");

if (screenApp) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const experienceFields = screenApp.querySelectorAll<HTMLElement>("[data-edit-key]");
  const editStatus = screenApp.querySelector<HTMLElement>("#editStatus");
  let storageAvailable = true;

  function reportStorageError(error: unknown): void {
    storageAvailable = false;
    if (editStatus) {
      editStatus.textContent = "This browser blocked saving; edits will last until this page is closed.";
    }
    console.error("Could not save portfolio experience edits.", error);
  }

  experienceFields.forEach((field) => {
    const editKey = field.dataset.editKey === undefined ? "" : field.dataset.editKey;
    const key = `arun-portfolio-${editKey}`;

    if (storageAvailable) {
      try {
        const savedValue = window.localStorage.getItem(key);
        if (savedValue !== null) {
          field.textContent = savedValue;
        }
      } catch (error: unknown) {
        reportStorageError(error);
      }
    }

    field.addEventListener("input", () => {
      if (!storageAvailable) return;

      try {
        const value = field.textContent === null ? "" : field.textContent;
        window.localStorage.setItem(key, value);
        if (editStatus) editStatus.textContent = "Experience changes saved on this device.";
      } catch (error: unknown) {
        reportStorageError(error);
      }
    });
  });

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
      const readField = (key: string): string => {
        const field = screenApp.querySelector<HTMLElement>(`[data-edit-key="${key}"]`);
        return field && field.textContent ? field.textContent.trim() : "";
      };
      const isPrompt = (value: string): boolean => /^(add\b|employment period$)/i.test(value);
      const company = readField("company");
      const jobTitle = readField("job-title");
      const period = readField("period");
      const technologies = readField("technologies");
      const responsibilities = readField("responsibilities");
      const achievement = readField("achievement");
      const experienceIsIncomplete = [company, period, responsibilities, achievement].some(
        (value) => !value || isPrompt(value)
      );
      const experience = experienceIsIncomplete
        ? "Employment details: Replace the prompts in the editable timeline with verified experience."
        : [
            `${jobTitle} | ${company}`,
            period,
            `Technologies: ${technologies}`,
            `Responsibilities: ${responsibilities}`,
            `Key achievement: ${achievement}`
          ].join("\n");
      const skills = Array.from(screenApp.querySelectorAll<HTMLElement>(".skill-card"))
        .map((card) => {
          const heading = card.querySelector("h3");
          const category = heading && heading.textContent ? heading.textContent.trim() : "";
          const items = Array.from(card.querySelectorAll(".skill-chips span"))
            .map((item) => item.textContent ? item.textContent.trim() : "")
            .filter(Boolean)
            .join(", ");
          return `${category}: ${items}`;
        })
        .join("\n");
      const resume = [
        "ARUN KUMAR M",
        "SOFTWARE DEVELOPER",
        "",
        "TECHNICAL SKILLS",
        skills,
        "",
        "PROFESSIONAL EXPERIENCE",
        experience
      ].join("\n");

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
          resumeStatus.textContent = experienceIsIncomplete
            ? "Resume draft downloaded. Add verified experience details to complete it."
            : "Resume downloaded.";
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
