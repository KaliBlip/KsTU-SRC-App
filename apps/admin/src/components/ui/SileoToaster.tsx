'use client';

import { useEffect } from 'react';
import { Toaster } from 'sileo';
import 'sileo/styles.css';

/**
 * Global Sileo physics-based toast host for the SRC Executive Portal.
 * Promotes `[data-sileo-viewport]` into the HTML Top Layer (`popover="manual"`)
 * so toasts remain visible even above open `<dialog>` modals (`showModal()`).
 */
export function SileoToaster() {
  useEffect(() => {
    const promoteToTopLayer = () => {
      const viewports = document.querySelectorAll<HTMLElement>('[data-sileo-viewport]');
      viewports.forEach((vp) => {
        if (typeof vp.showPopover !== 'function') return;
        try {
          if (vp.getAttribute('popover') !== 'manual') {
            vp.setAttribute('popover', 'manual');
          }
          if (vp.matches(':popover-open')) {
            vp.hidePopover();
          }
          vp.showPopover();
        } catch {
          // Ignore if popover state transition is unsupported
        }
      });
    };

    promoteToTopLayer();

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (
          (m.type === 'attributes' &&
            m.attributeName === 'open' &&
            m.target instanceof HTMLDialogElement &&
            m.target.open) ||
          (m.type === 'childList' &&
            Array.from(m.addedNodes).some(
              (n) =>
                n instanceof HTMLElement &&
                (n.hasAttribute('data-sileo-viewport') ||
                  Boolean(n.querySelector?.('[data-sileo-viewport]'))),
            ))
        ) {
          promoteToTopLayer();
          break;
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open'],
    });

    return () => observer.disconnect();
  }, []);

  return <Toaster position="top-right" theme="light" />;
}
