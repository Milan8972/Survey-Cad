;;; SurveyPro CAD 2025 - Road Alignment Chainage Labels (sp_chainage.lsp)
(defun sp:fmt-ch (m / km rem)
  (setq km (fix (/ m 1000.0))
        rem (- m (* km 1000.0)))
  (strcat (itoa km) "+" (if (< rem 10.0) "00" (if (< rem 100.0) "0" "")) (rtos rem 2 2)))

(defun c:SPCH (/ ent obj total intv d pt)
  (vl-load-com)
  (setq ent (car (entsel "\nSelect road alignment polyline: ")))
  (if ent
    (progn
      (setq obj (vlax-ename->vla-object ent)
            total (vlax-curve-getDistAtParam obj (vlax-curve-getEndParam obj))
            intv (cond ((getdist "\nChainage interval (m) <25.0>: ")) (25.0))
            d 0.0)
      (while (<= d total)
        (setq pt (vlax-curve-getPointAtDist obj d))
        (if pt
          (command "_.TEXT" "_M" pt 1.5 0.0 (sp:fmt-ch d)))
        (setq d (+ d intv)))
      (princ (strcat "\n[SPCH] Placed chainage labels up to " (sp:fmt-ch total)))))
  (princ))