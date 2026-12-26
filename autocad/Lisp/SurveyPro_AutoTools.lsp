;;; ====================================================================
;;; SurveyPro CAD 2025 — Ready-to-Click AutoLISP Toolset
;;; Auto-loaded by SurveyPro.mnl on CUILOAD.
;;; Command line typing is OPTIONAL — click any Ribbon/MenuBar button!
;;; ====================================================================

(vl-load-com)

;; Ensure standard SurveyPro layers exist
(defun sp:ensure-layer (lay color)
  (if (not (tblsearch "LAYER" lay))
    (command "_.LAYER" "_M" lay "_C" (itoa color) lay "")))

;; 1. SPEN — Click points to display Easting, Northing, Elevation
(defun c:SPEN (/ pt e n z txt olderr)
  (setq olderr *error*)
  (defun *error* (msg)
    (setq *error* olderr)
    (if (not (member msg '("Function cancelled" "quit / exit abort")))
      (princ (strcat "\n[SPEN] " msg)))
    (princ))
  (sp:ensure-layer "SP-TEXT" 7)
  (while (setq pt (getpoint "\nClick point for E/N/Z label (Esc/Enter to stop): "))
    (setq e (rtos (car pt) 2 3)
          n (rtos (cadr pt) 2 3)
          z (rtos (caddr pt) 2 3)
          txt (strcat "E: " e "\\PN: " n "\\PZ: " z))
    (command "_.MTEXT" pt "_H" 1.5 "_W" 0 txt "")
    (princ (strcat "\nE=" e "  N=" n "  Z=" z)))
  (setq *error* olderr)
  (princ))

;; 2. SPAREA — Click closed polyline to calculate & label m², ha, acres
(defun c:SPAREA (/ ent obj sqm ha ac minpt maxpt cx cy lbl)
  (sp:ensure-layer "SP-TEXT" 7)
  (setq ent (car (entsel "\nClick closed polyline: ")))
  (if ent
    (progn
      (setq obj (vlax-ename->vla-object ent))
      (if (and (vlax-property-available-p obj 'Area)
               (or (= (vla-get-ObjectName obj) "AcDbPolyline")
                   (= (vla-get-ObjectName obj) "AcDb2dPolyline"))
               (= (vla-get-Closed obj) :vlax-true))
        (progn
          (setq sqm (vla-get-Area obj)
                ha (/ sqm 10000.0)
                ac (/ sqm 4046.8564224))
          (vla-GetBoundingBox obj 'minpt 'maxpt)
          (setq minpt (vlax-safearray->list minpt)
                maxpt (vlax-safearray->list maxpt)
                cx (/ (+ (car minpt) (car maxpt)) 2.0)
                cy (/ (+ (cadr minpt) (cadr maxpt)) 2.0)
                lbl (strcat "Area: " (rtos sqm 2 2) " m²\\P"
                            (rtos ha 2 4) " ha / " (rtos ac 2 4) " ac"))
          (command "_.MTEXT" (list cx cy 0.0) "_J" "_MC" "_H" 1.5 "_W" 0 lbl "")
          (alert (strcat "Closed Polyline Area\n\n"
                         (rtos sqm 2 3) " m²\n"
                         (rtos ha 2 4) " hectares\n"
                         (rtos ac 2 4) " acres")))
        (alert "Please select a CLOSED polyline.")))
    (princ "\n[SPAREA] Cancelled."))
  (princ))

;; 3. SPTEXT — Click points to place batch numbered text labels
(defun c:SPTEXT (/ pref num hgt pt lbl)
  (sp:ensure-layer "SP-TEXT" 7)
  (setq pref (getstring T "\nPrefix <PT->: "))
  (if (= pref "") (setq pref "PT-"))
  (setq num (getint "\nStarting number <1>: "))
  (if (null num) (setq num 1))
  (setq hgt (getdist "\nText height (m) <1.5>: "))
  (if (null hgt) (setq hgt 1.5))
  (while (setq pt (getpoint (strcat "\nClick location for " pref (itoa num) " (Enter to finish): ")))
    (setq lbl (strcat pref (itoa num)))
    (command "_.TEXT" "_M" pt hgt 0.0 lbl)
    (setq num (1+ num)))
  (princ))

;; 4. SPCH & SPCHLBL — Click road alignment polyline for chainage labels
(defun sp:fmt-ch (m / km rem)
  (setq km (fix (/ m 1000.0))
        rem (- m (* km 1000.0)))
  (strcat (itoa km) "+" (if (< rem 10.0) "00" (if (< rem 100.0) "0" "")) (rtos rem 2 2)))

(defun c:SPCH (/ ent obj total intv d pt)
  (sp:ensure-layer "SP-ROAD" 1)
  (setq ent (car (entsel "\nClick road alignment polyline: ")))
  (if ent
    (progn
      (setq obj (vlax-ename->vla-object ent)
            total (vlax-curve-getDistAtParam obj (vlax-curve-getEndParam obj))
            intv (getdist "\nChainage interval (m) <25.0>: "))
      (if (null intv) (setq intv 25.0))
      (setq d 0.0)
      (while (<= d total)
        (setq pt (vlax-curve-getPointAtDist obj d))
        (if pt (command "_.TEXT" "_M" pt 1.5 0.0 (sp:fmt-ch d)))
        (setq d (+ d intv)))
      (alert (strcat "Placed chainage labels up to " (sp:fmt-ch total)))))
  (princ))

(defun c:SPCHLBL () (c:SPCH))

;; 5. SPLAYER — Create standard SurveyPro layers in one click
(defun c:SPLAYER ()
  (sp:ensure-layer "SP-POINTS" 3)
  (sp:ensure-layer "SP-TEXT" 7)
  (sp:ensure-layer "SP-ROAD" 1)
  (sp:ensure-layer "SP-ROW" 2)
  (sp:ensure-layer "SP-BOUNDARY" 5)
  (alert "Created standard SurveyPro layers:\nSP-POINTS, SP-TEXT, SP-ROAD, SP-ROW, SP-BOUNDARY")
  (princ))

;; 6. SPUNIT — Set metric precision (Meters, 3 decimals)
(defun c:SPUNIT ()
  (setvar "INSUNITS" 6)
  (setvar "LUNITS" 2)
  (setvar "LUPREC" 3)
  (setvar "AUNITS" 0)
  (setvar "AUPREC" 2)
  (alert "Drawing units configured:\nMetric (Meters) · 3 decimal places")
  (princ))

;; 7. SPHELP — Friendly dialog showing click-to-run & optional commands
(defun c:SPHELP ()
  (alert
    (strcat
      "SurveyPro CAD 2025 — Quick Help\n\n"
      "Click any button on the SurveyPro Ribbon or Menu Bar.\n"
      "Command line typing is optional!\n\n"
      "Ready via LISP (auto-loaded on CUILOAD):\n"
      "  EN Coord (SPEN), Area Calc (SPAREA),\n"
      "  Batch Text (SPTEXT), Chainage (SPCH),\n"
      "  Layers (SPLAYER), Units (SPUNIT).\n\n"
      "Advanced tools (Clipboard, KMZ, Road Earthwork):\n"
      "  Place SurveyPro.CAD2025.dll in the same folder\n"
      "  as SurveyPro.cuix — it auto-loads on CUILOAD."))
  (princ))

(princ "\n[SurveyPro AutoTools] Click-to-run LISP commands loaded.")
(princ)
