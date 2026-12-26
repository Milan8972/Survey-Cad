;;; ============================================================
;;; SurveyPro CAD 2025 - Combined AutoLISP Loader
;;; Loads individual modules cleanly with error isolation.
;;; Compatible with AutoCAD 2025 (64-bit Windows)
;;; ============================================================

(vl-load-com)

(setq *surveypro-root*
  (cond
    ((findfile "SurveyPro_Loader.lsp")
     (vl-filename-directory (findfile "SurveyPro_Loader.lsp")))
    (T (getvar "DWGPREFIX"))))

(defun sp:safe-load (fname / full)
  (setq full (strcat *surveypro-root* "\\" fname))
  (if (findfile full)
    (progn
      (load full)
      (princ (strcat "\n[SurveyPro] Loaded " fname)))
    (princ (strcat "\n[SurveyPro WARNING] Missing module: " fname))))

(sp:safe-load "sp_en.lsp")
(sp:safe-load "sp_area.lsp")
(sp:safe-load "sp_text.lsp")
(sp:safe-load "sp_chainage.lsp")

(princ "\n[SurveyPro CAD 2025] LISP modules ready. Commands: SPEN, SPAREA, SPTEXT, SPCH")
(princ)