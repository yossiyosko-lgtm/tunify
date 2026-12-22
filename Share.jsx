import React, { useState, useRef, useEffect } from "react";
import { Share2 } from "lucide-react";
import { createPortal } from "react-dom";
export function Share({ profile, load, board = false }) {
  const dialog = useRef(),
    [card, set] = useState(null),
    [pdf, ready] = useState(null),
    [msg, say] = useState("");
  const serial = useRef(0);
  useEffect(
    () => () => {
      serial.current++;
    },
    [],
  );
  useEffect(
    () => () => {
      if (card) URL.revokeObjectURL(card.src);
    },
    [card],
  );
  useEffect(
    () => () => {
      if (pdf) URL.revokeObjectURL(pdf.src);
    },
    [pdf],
  );
  async function open() {
    const key = ++serial.current;
    dialog.current.showModal();
    set(null);
    ready(null);
    say("מכינים את הכרטיס…");
    try {
      const [mod, data] = await Promise.all([import("./share.mjs"), load()]);
      const result = await mod.makeCard(profile, data);
      if (key !== serial.current) return;
      set({ ...result, src: URL.createObjectURL(result.image) });
      say("");
      const file = await result.pdf();
      if (key === serial.current)
        ready({ file, src: URL.createObjectURL(file) });
    } catch {
      if (key === serial.current) say("לא ניתן להכין את הקובץ כרגע. נסו שוב.");
    }
  }
  function can(file) {
    return navigator.share && navigator.canShare?.({ files: [file] });
  }
  async function send(file) {
    try {
      await navigator.share({
        files: [file],
        title: "Tunify",
        text: card.text,
      });
    } catch (e) {
      if (e.name !== "AbortError")
        say("אפשר להוריד את הקובץ ולצרף אותו בוואטסאפ.");
    }
  }
  return (
    <>
      <button className="share-open" onClick={open}>
        <Share2 size={16} />
        {board ? "שיתוף הדירוג שלי" : "שתף את ההישג שלי"}
      </button>
      {createPortal(
        <dialog
          className="share-dialog"
          ref={dialog}
          aria-label="שיתוף ההישג"
          onClose={() => {
            serial.current++;
            set(null);
            ready(null);
          }}
        >
          <div>
            <strong>שיתוף ההישג שלי</strong>
            <button onClick={() => dialog.current.close()} aria-label="סגירה">
              ×
            </button>
          </div>
          {card && (
            <>
              <img
                src={card.src}
                alt="תצוגה מקדימה של הכרטיס עם השם, הניקוד והדירוג"
              />
              {can(card.image) ? (
                <button onClick={() => send(card.image)}>
                  שיתוף תמונה וקישור
                </button>
              ) : (
                <a
                  href={"https://wa.me/?text=" + encodeURIComponent(card.text)}
                  target="_blank"
                  rel="noreferrer"
                >
                  שליחת קישור בוואטסאפ
                </a>
              )}
              <div>
                <a download="Tunify.png" href={card.src}>
                  הורדת תמונה
                </a>
                {pdf ? (
                  <a download="Tunify.pdf" href={pdf.src}>
                    הורדת PDF
                  </a>
                ) : (
                  !msg && "מכינים PDF…"
                )}
              </div>
              {pdf && can(pdf.file) && (
                <button onClick={() => send(pdf.file)}>שיתוף PDF</button>
              )}
              <small>
                {can(card.image)
                  ? "בחרו בוואטסאפ בתפריט השיתוף."
                  : "כדי לצרף תמונה בוואטסאפ, הורידו אותה והוסיפו אותה לשיחה."}{" "}
                הכרטיס כולל את השם המוצג בפרופיל. ה־PDF כולל את כל הטבלה הזמינה.
              </small>
            </>
          )}
          <small role="status">{msg}</small>
        </dialog>,
        document.body,
      )}
    </>
  );
}
