import JSZip from 'jszip';

export interface CuixCommandDef {
  id: string;
  label: string;
  macro: string;
  tooltip: string;
  panel: 'SURVEY' | 'CLIPBOARD' | 'GIS' | 'ROAD' | 'SETTINGS';
  iconKey: string;
  color: string;
  requiresDll?: boolean;
}

export const CUIX_COMMANDS: CuixCommandDef[] = [
  // SURVEY
  { id: 'SPEN', label: 'EN Coord', macro: '^C^CSPEN ', tooltip: 'Click to pick point — displays Easting, Northing & Elevation (LISP ready)', panel: 'SURVEY', iconKey: 'EN', color: '#1D4ED8' },
  { id: 'SPAREA', label: 'Area Calc', macro: '^C^CSPAREA ', tooltip: 'Click closed polyline — labels area in m², hectares & acres (LISP ready)', panel: 'SURVEY', iconKey: 'AR', color: '#1D4ED8' },
  { id: 'SPTEXT', label: 'Batch Text', macro: '^C^CSPTEXT ', tooltip: 'Click points — places numbered custom text labels (LISP ready)', panel: 'SURVEY', iconKey: 'TX', color: '#1D4ED8' },
  { id: 'SPIMP', label: 'Point Import', macro: '^C^CSPIMP ', tooltip: 'Import PENZD CSV points with preview & validation (DLL)', panel: 'SURVEY', iconKey: 'IN', color: '#0369A1', requiresDll: true },
  { id: 'SPEXP', label: 'Point Export', macro: '^C^CSPEXP ', tooltip: 'Export PENZD coordinates to CSV/Excel (DLL)', panel: 'SURVEY', iconKey: 'EX', color: '#0369A1', requiresDll: true },
  { id: 'SPPLX', label: 'Poly Vertices', macro: '^C^CSPPLX ', tooltip: 'Export polyline vertices with chainage & XYZ (DLL)', panel: 'SURVEY', iconKey: 'PL', color: '#0369A1', requiresDll: true },

  // CLIPBOARD
  { id: 'SPCLIPIN', label: 'Excel to CAD', macro: '^C^CSPCLIPIN ', tooltip: 'Paste copied Excel range as TABLE, MTEXT, or TEXT (DLL)', panel: 'CLIPBOARD', iconKey: 'CI', color: '#0F766E', requiresDll: true },
  { id: 'SPCLIPOUT', label: 'CAD to Excel', macro: '^C^CSPCLIPOUT ', tooltip: 'Copy selected CAD coordinates & text for Excel (DLL)', panel: 'CLIPBOARD', iconKey: 'CO', color: '#0F766E', requiresDll: true },
  { id: 'SPTBLIMP', label: 'Table Import', macro: '^C^CSPTBLIMP ', tooltip: 'Import CSV/TSV directly as native AutoCAD Table (DLL)', panel: 'CLIPBOARD', iconKey: 'TB', color: '#0F766E', requiresDll: true },

  // GIS
  { id: 'SPUTM', label: 'UTM Settings', macro: '^C^CSPUTM ', tooltip: 'Configure UTM Zone 1-60, Hemisphere, and Datum (DLL)', panel: 'GIS', iconKey: 'UT', color: '#4338CA', requiresDll: true },
  { id: 'SPKML', label: 'KML Export', macro: '^C^CSPKML ', tooltip: 'Export points, lines, and polygons to KML 2.2 XML (DLL)', panel: 'GIS', iconKey: 'KM', color: '#4338CA', requiresDll: true },
  { id: 'SPKMZ', label: 'KMZ Export', macro: '^C^CSPKMZ ', tooltip: 'Export compressed KMZ package for Google Earth Pro (DLL)', panel: 'GIS', iconKey: 'KZ', color: '#4338CA', requiresDll: true },

  // ROAD
  { id: 'SPCH', label: 'Alignment', macro: '^C^CSPCH ', tooltip: 'Select alignment polyline — places chainage labels (LISP ready)', panel: 'ROAD', iconKey: 'AL', color: '#B45309' },
  { id: 'SPCHLBL', label: 'Chainage Lbl', macro: '^C^CSPCHLBL ', tooltip: 'Place formatted 0+000.000 chainage labels (LISP ready)', panel: 'ROAD', iconKey: 'CH', color: '#B45309' },
  { id: 'SPLSEC', label: 'L-Section', macro: '^C^CSPLSEC ', tooltip: 'Generate longitudinal ground vs formation profile (DLL)', panel: 'ROAD', iconKey: 'LS', color: '#B45309', requiresDll: true },
  { id: 'SPXSEC', label: 'Cross-Section', macro: '^C^CSPXSEC ', tooltip: 'Generate transverse cut/fill cross-sections (DLL)', panel: 'ROAD', iconKey: 'XS', color: '#B45309', requiresDll: true },
  { id: 'SPCF', label: 'Cut & Fill', macro: '^C^CSPCF ', tooltip: 'Calculate cut/fill depths and station conditions (DLL)', panel: 'ROAD', iconKey: 'CF', color: '#B91C1C', requiresDll: true },
  { id: 'SPVOL', label: 'Earthwork', macro: '^C^CSPVOL ', tooltip: 'Average End-Area cut/fill volume calculation (DLL)', panel: 'ROAD', iconKey: 'VL', color: '#15803D', requiresDll: true },
  { id: 'SPROW', label: 'ROW Check', macro: '^C^CSPROW ', tooltip: 'Extract & validate Right-of-Way boundaries (DLL)', panel: 'ROAD', iconKey: 'RW', color: '#B45309', requiresDll: true },

  // SETTINGS
  { id: 'SPCFG', label: 'Configuration', macro: '^C^CSPCFG ', tooltip: 'Units, coordinate order, layers & drawing scales (DLL)', panel: 'SETTINGS', iconKey: 'CF', color: '#334155', requiresDll: true },
  { id: 'SPUNIT', label: 'Units', macro: '^C^CSPUNIT ', tooltip: 'Set metric units & precision (LISP ready)', panel: 'SETTINGS', iconKey: 'UN', color: '#334155' },
  { id: 'SPLAYER', label: 'Layers', macro: '^C^CSPLAYER ', tooltip: 'Create SurveyPro standard CAD layers (LISP ready)', panel: 'SETTINGS', iconKey: 'LY', color: '#334155' },
  { id: 'SPHELP', label: 'Help', macro: '^C^CSPHELP ', tooltip: 'Display SurveyPro CAD 2025 quick reference (LISP ready)', panel: 'SETTINGS', iconKey: '?', color: '#334155' },
];

export const CUIX_PANEL_ORDER: CuixCommandDef['panel'][] = ['SURVEY', 'CLIPBOARD', 'GIS', 'ROAD', 'SETTINGS'];

const PANEL_DISPLAY: Record<CuixCommandDef['panel'], string> = {
  SURVEY: 'Survey Tools',
  CLIPBOARD: 'Excel Clipboard',
  GIS: 'GIS / KML / KMZ',
  ROAD: 'Road Engineering',
  SETTINGS: 'Settings & Help',
};

function escapeXml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function buildContentTypesXml(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="cui" ContentType="application/xml" />
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml" />
  <Default Extension="png" ContentType="image/png" />
  <Default Extension="xml" ContentType="application/xml" />
</Types>`;
}

export function buildRootRelsXml(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Type="http://schemas.autodesk.com/autocad/cui/header" Target="/Header.cui" Id="rIdHeader" />
  <Relationship Type="http://schemas.autodesk.com/autocad/cui/menugroup" Target="/MenuGroup.cui" Id="rIdMenuGroup" />
  <Relationship Type="http://schemas.autodesk.com/autocad/cui/ribbonroot" Target="/RibbonRoot.cui" Id="rIdRibbonRoot" />
  <Relationship Type="http://schemas.autodesk.com/autocad/cui/workspaceroot" Target="/WorkspaceRoot.cui" Id="rIdWorkspaceRoot" />
</Relationships>`;
}

export function buildHeaderCuiXml(menuGroupName: string): string {
  const now = new Date().toISOString();
  return `<?xml version="1.0" encoding="utf-8"?>
<CustSection xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <FileVersion MajorVersion="1" MinorVersion="0" IncrementalVersion="0" UserVersion="1" />
  <Header>
    <CommonConfiguration>
      <CommonItems>
        <ModifiedRev MajorVersion="25" MinorVersion="0" UserVersion="1" />
      </CommonItems>
    </CommonConfiguration>
    <WorkspaceRoot />
    <MenuGroupName>${escapeXml(menuGroupName)}</MenuGroupName>
    <Description>SurveyPro CAD 2025 Partial Customization (Ribbon + MenuBar + Auto-Load MNL)</Description>
    <CreatedBy>SurveyPro CAD 2025</CreatedBy>
    <LastModified>${now}</LastModified>
  </Header>
</CustSection>`;
}

export function buildMenuGroupCuiXml(menuGroupName: string): string {
  const macrosXml = CUIX_COMMANDS.map((cmd) => {
    const uid = `MM_${cmd.id}`;
    return `      <MenuMacro UID="${uid}">
        <Macro type="Any">
          <Revision MajorVersion="25" MinorVersion="0" UserVersion="1" />
          <ModifiedRev MajorVersion="25" MinorVersion="0" UserVersion="1" />
          <Name xlate="true">${escapeXml(cmd.label)}</Name>
          <Command>${escapeXml(cmd.macro)}</Command>
          <HelpString xlate="true">${escapeXml(cmd.tooltip)}</HelpString>
          <SmallImage Name="Images/${cmd.id}_16.png" />
          <LargeImage Name="Images/${cmd.id}_32.png" />
        </Macro>
      </MenuMacro>`;
  }).join('\n');

  // Classic Pull-Down MenuBar (shown when MENUBAR = 1, enabled automatically by SurveyPro.mnl)
  const subMenusXml = CUIX_PANEL_ORDER.map((panel) => {
    const cmds = CUIX_COMMANDS.filter((c) => c.panel === panel);
    const itemsXml = cmds
      .map(
        (cmd) => `        <PopMenuItem IsSeparator="false" UID="PMI_${cmd.id}">
          <NameRef UID="NR_${cmd.id}" xlate="true">${escapeXml(cmd.label)}</NameRef>
          <MenuItem>
            <MacroRef MenuMacroID="MM_${cmd.id}" />
          </MenuItem>
        </PopMenuItem>`
      )
      .join('\n');
    return `      <PopMenuItem IsSeparator="false" UID="PMISUB_${panel}">
        <NameRef UID="NRSUB_${panel}" xlate="true">${escapeXml(PANEL_DISPLAY[panel])}</NameRef>
        <PopMenu UID="PMSUB_${panel}" hasDiesel="false">
          <Name xlate="true">${escapeXml(PANEL_DISPLAY[panel])}</Name>
${itemsXml}
        </PopMenu>
      </PopMenuItem>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="utf-8"?>
<MenuGroup xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" Name="${escapeXml(menuGroupName)}">
  <MacroGroup Name="SurveyProMacros">
${macrosXml}
  </MacroGroup>
  <MenuRoot>
    <PopMenuRoot>
      <PopMenu UID="PM_SURVEYPRO_HOME" hasDiesel="false">
        <Alias>POP_SURVEYPRO</Alias>
        <Name xlate="true">SurveyPro</Name>
${subMenusXml}
      </PopMenu>
    </PopMenuRoot>
  </MenuRoot>
</MenuGroup>`;
}

export function buildRibbonRootCuiXml(menuGroupName: string): string {
  const panelSourcesXml = CUIX_PANEL_ORDER.map((panel) => {
    const cmds = CUIX_COMMANDS.filter((c) => c.panel === panel);
    const buttonsXml = cmds
      .map(
        (cmd) => `          <RibbonCommandButton UID="RBTN_${cmd.id}" Id="RBTN_${cmd.id}" Text="${escapeXml(cmd.label)}" TooltipTitle="${escapeXml(cmd.label)}" ButtonStyle="LargeWithText" MenuMacroID="MM_${cmd.id}">
            <TooltipContent>${escapeXml(cmd.tooltip)}</TooltipContent>
          </RibbonCommandButton>`
      )
      .join('\n');

    return `      <RibbonPanelSource UID="RPS_${panel}" Text="${panel}" HiddenInEditor="false">
        <Name xlate="true">${panel}</Name>
        <RibbonRow UID="RROW_${panel}">
${buttonsXml}
        </RibbonRow>
      </RibbonPanelSource>`;
  }).join('\n');

  const tabRefsXml = CUIX_PANEL_ORDER.map(
    (panel) => `        <RibbonPanelSourceReference UID="RPSR_${panel}" PanelId="RPS_${panel}" ResizeStyle="Default" />`
  ).join('\n');

  return `<?xml version="1.0" encoding="utf-8"?>
<RibbonRoot xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <RibbonPanelSourceCollection>
${panelSourcesXml}
  </RibbonPanelSourceCollection>
  <RibbonTabSourceCollection>
    <RibbonTabSource UID="RTS_SURVEYPRO" Text="SurveyPro" Name="SurveyPro CAD 2025" DefaultDisplay="AddToWorkspace" WorkspaceBehavior="MergeTab">
      <Name xlate="true">SurveyPro</Name>
      <DisplayName>${escapeXml(menuGroupName)}</DisplayName>
${tabRefsXml}
    </RibbonTabSource>
  </RibbonTabSourceCollection>
</RibbonRoot>`;
}

export function buildWorkspaceRootCuiXml(menuGroupName: string): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<WorkspaceRoot xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <WorkspaceConfigRoot />
  <WSMenuBar>
    <WSPopMenu UID="WSPM_SURVEYPRO" MenuGroup="${escapeXml(menuGroupName)}" PopMenuId="PM_SURVEYPRO_HOME" Display="true" />
  </WSMenuBar>
  <WSRibbonRoot>
    <WSRibbonTabSourceReference UID="WSRTR_SURVEYPRO" TabId="RTS_SURVEYPRO" MenuGroup="${escapeXml(menuGroupName)}" Show="true" />
  </WSRibbonRoot>
</WorkspaceRoot>`;
}

/**
 * Generates SurveyPro.mnl — AutoCAD automatically executes this LISP file
 * the moment SurveyPro.cuix is loaded via CUILOAD.
 * Enables MenuBar, loads all SurveyPro LISP tools (so clicking Ribbon/MenuBar
 * buttons runs immediately; typing commands is optional), and auto-NETLOADs
 * SurveyPro.CAD2025.dll if placed in the same folder.
 */
export function buildSurveyProMnl(menuGroupName = 'SURVEYPRO2025'): string {
  return `;;; ====================================================================
;;; SurveyPro CAD 2025 — Automatic Loader (SurveyPro.mnl)
;;; AutoCAD executes this file AUTOMATICALLY when you run CUILOAD
;;; and select SurveyPro.cuix from the same folder.
;;; Click any button on the SurveyPro Ribbon or Menu Bar — typing
;;; LISP commands in the command line is completely optional.
;;; ====================================================================

(vl-load-com)

;; 1. Ensure both the Ribbon and the classic Menu Bar are visible
(if (and (getvar "MENUBAR") (= (getvar "MENUBAR") 0))
  (setvar "MENUBAR" 1))

;; 2. Detect the exact folder containing SurveyPro.cuix / SurveyPro.mnl
(setq *sp-home*
  (cond
    ((findfile "SurveyPro.mnl") (vl-filename-directory (findfile "SurveyPro.mnl")))
    ((findfile "SurveyPro.cuix") (vl-filename-directory (findfile "SurveyPro.cuix")))
    (T (getvar "DWGPREFIX"))))

;; 3. Safely load companion AutoLISP modules automatically
(defun sp:auto-load-lisp (filename / fullpath)
  (setq fullpath (strcat *sp-home* "\\\\" filename))
  (cond
    ((findfile fullpath)
     (load fullpath)
     (princ (strcat "\\n[SurveyPro] Loaded " filename)))
    ((findfile filename)
     (load (findfile filename))
     (princ (strcat "\\n[SurveyPro] Loaded " filename)))
    (T nil)))

(sp:auto-load-lisp "SurveyPro_AutoTools.lsp")
(sp:auto-load-lisp "sp_en.lsp")
(sp:auto-load-lisp "sp_area.lsp")
(sp:auto-load-lisp "sp_text.lsp")
(sp:auto-load-lisp "sp_chainage.lsp")

;; 4. Automatically NETLOAD SurveyPro.CAD2025.dll if placed in the same folder
(setq *sp-dll* (strcat *sp-home* "\\\\SurveyPro.CAD2025.dll"))
(if (findfile *sp-dll*)
  (progn
    (vl-catch-all-apply
      '(lambda () (command "_.NETLOAD" *sp-dll*)))
    (princ "\\n[SurveyPro] Loaded .NET 8 plugin: SurveyPro.CAD2025.dll"))
  (princ "\\n[SurveyPro] LISP tools ready (place SurveyPro.CAD2025.dll here to enable GIS/Clipboard/.NET commands)."))

;; 5. Ensure SurveyPro pull-down menu is loaded into the Menu Bar
(if (not (menugroup "${menuGroupName}"))
  (princ "\\n[SurveyPro] Warning: MenuGroup ${menuGroupName} not yet registered."))

(princ "\\n[SurveyPro CAD 2025] Ribbon & MenuBar ready. Click tools directly (command line is optional).")
(princ)
`;
}

/**
 * Self-contained AutoLISP suite bundled alongside SurveyPro.cuix so every
 * core button works immediately after CUILOAD with zero extra setup.
 */
export function buildSurveyProAutoToolsLisp(): string {
  return `;;; ====================================================================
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
      (princ (strcat "\\n[SPEN] " msg)))
    (princ))
  (sp:ensure-layer "SP-TEXT" 7)
  (while (setq pt (getpoint "\\nClick point for E/N/Z label (Esc/Enter to stop): "))
    (setq e (rtos (car pt) 2 3)
          n (rtos (cadr pt) 2 3)
          z (rtos (caddr pt) 2 3)
          txt (strcat "E: " e "\\\\PN: " n "\\\\PZ: " z))
    (command "_.MTEXT" pt "_H" 1.5 "_W" 0 txt "")
    (princ (strcat "\\nE=" e "  N=" n "  Z=" z)))
  (setq *error* olderr)
  (princ))

;; 2. SPAREA — Click closed polyline to calculate & label m², ha, acres
(defun c:SPAREA (/ ent obj sqm ha ac minpt maxpt cx cy lbl)
  (sp:ensure-layer "SP-TEXT" 7)
  (setq ent (car (entsel "\\nClick closed polyline: ")))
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
                lbl (strcat "Area: " (rtos sqm 2 2) " m²\\\\P"
                            (rtos ha 2 4) " ha / " (rtos ac 2 4) " ac"))
          (command "_.MTEXT" (list cx cy 0.0) "_J" "_MC" "_H" 1.5 "_W" 0 lbl "")
          (alert (strcat "Closed Polyline Area\\n\\n"
                         (rtos sqm 2 3) " m²\\n"
                         (rtos ha 2 4) " hectares\\n"
                         (rtos ac 2 4) " acres")))
        (alert "Please select a CLOSED polyline.")))
    (princ "\\n[SPAREA] Cancelled."))
  (princ))

;; 3. SPTEXT — Click points to place batch numbered text labels
(defun c:SPTEXT (/ pref num hgt pt lbl)
  (sp:ensure-layer "SP-TEXT" 7)
  (setq pref (getstring T "\\nPrefix <PT->: "))
  (if (= pref "") (setq pref "PT-"))
  (setq num (getint "\\nStarting number <1>: "))
  (if (null num) (setq num 1))
  (setq hgt (getdist "\\nText height (m) <1.5>: "))
  (if (null hgt) (setq hgt 1.5))
  (while (setq pt (getpoint (strcat "\\nClick location for " pref (itoa num) " (Enter to finish): ")))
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
  (setq ent (car (entsel "\\nClick road alignment polyline: ")))
  (if ent
    (progn
      (setq obj (vlax-ename->vla-object ent)
            total (vlax-curve-getDistAtParam obj (vlax-curve-getEndParam obj))
            intv (getdist "\\nChainage interval (m) <25.0>: "))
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
  (alert "Created standard SurveyPro layers:\\nSP-POINTS, SP-TEXT, SP-ROAD, SP-ROW, SP-BOUNDARY")
  (princ))

;; 6. SPUNIT — Set metric precision (Meters, 3 decimals)
(defun c:SPUNIT ()
  (setvar "INSUNITS" 6)
  (setvar "LUNITS" 2)
  (setvar "LUPREC" 3)
  (setvar "AUNITS" 0)
  (setvar "AUPREC" 2)
  (alert "Drawing units configured:\\nMetric (Meters) · 3 decimal places")
  (princ))

;; 7. SPHELP — Friendly dialog showing click-to-run & optional commands
(defun c:SPHELP ()
  (alert
    (strcat
      "SurveyPro CAD 2025 — Quick Help\\n\\n"
      "Click any button on the SurveyPro Ribbon or Menu Bar.\\n"
      "Command line typing is optional!\\n\\n"
      "Ready via LISP (auto-loaded on CUILOAD):\\n"
      "  EN Coord (SPEN), Area Calc (SPAREA),\\n"
      "  Batch Text (SPTEXT), Chainage (SPCH),\\n"
      "  Layers (SPLAYER), Units (SPUNIT).\\n\\n"
      "Advanced tools (Clipboard, KMZ, Road Earthwork):\\n"
      "  Place SurveyPro.CAD2025.dll in the same folder\\n"
      "  as SurveyPro.cuix — it auto-loads on CUILOAD."))
  (princ))

(princ "\\n[SurveyPro AutoTools] Click-to-run LISP commands loaded.")
(princ)
`;
}

function renderIconPngBytes(label: string, bgHex: string, size: number): Promise<Uint8Array> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(new Uint8Array());
      return;
    }

    const r = Math.max(2, Math.round(size * 0.18));
    ctx.fillStyle = bgHex;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(size - r, 0);
    ctx.quadraticCurveTo(size, 0, size, r);
    ctx.lineTo(size, size - r);
    ctx.quadraticCurveTo(size, size, size - r, size);
    ctx.lineTo(r, size);
    ctx.quadraticCurveTo(0, size, 0, size - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = Math.max(1, size / 32);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(size * (label.length > 1 ? 0.42 : 0.56))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, size / 2, size / 2 + (size >= 32 ? 1 : 0.5));

    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(new Uint8Array());
        return;
      }
      blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf)));
    }, 'image/png');
  });
}

export interface GeneratedCuixResult {
  blob: Blob;
  sizeBytes: number;
  entries: string[];
  xmlChecks: { file: string; valid: boolean; error?: string }[];
  xmlPreviews: Record<string, string>;
  iconCount: number;
  commandCount: number;
  mnlContent: string;
  autoToolsLisp: string;
}

export async function generateSurveyProCuix(menuGroupName = 'SURVEYPRO2025'): Promise<GeneratedCuixResult> {
  const zip = new JSZip();
  const group = menuGroupName.trim().toUpperCase().replaceAll(/[^A-Z0-9_]/g, '') || 'SURVEYPRO2025';

  const xmlFiles: Record<string, string> = {
    '[Content_Types].xml': buildContentTypesXml(),
    '_rels/.rels': buildRootRelsXml(),
    'Header.cui': buildHeaderCuiXml(group),
    'MenuGroup.cui': buildMenuGroupCuiXml(group),
    'RibbonRoot.cui': buildRibbonRootCuiXml(group),
    'WorkspaceRoot.cui': buildWorkspaceRootCuiXml(group),
  };

  const xmlChecks: { file: string; valid: boolean; error?: string }[] = [];
  const parser = new DOMParser();

  for (const [name, content] of Object.entries(xmlFiles)) {
    const doc = parser.parseFromString(content, 'application/xml');
    const errNode = doc.getElementsByTagName('parsererror')[0];
    xmlChecks.push({
      file: name,
      valid: !errNode,
      error: errNode ? errNode.textContent?.slice(0, 120) ?? 'XML parse error' : undefined,
    });
    zip.file(name, content);
  }

  let iconCount = 0;
  for (const cmd of CUIX_COMMANDS) {
    const png16 = await renderIconPngBytes(cmd.iconKey, cmd.color, 16);
    const png32 = await renderIconPngBytes(cmd.iconKey, cmd.color, 32);
    if (png16.byteLength > 0) {
      zip.file(`Images/${cmd.id}_16.png`, png16);
      iconCount++;
    }
    if (png32.byteLength > 0) {
      zip.file(`Images/${cmd.id}_32.png`, png32);
      iconCount++;
    }
  }

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const entries = Object.keys(zip.files).sort();

  return {
    blob,
    sizeBytes: blob.size,
    entries,
    xmlChecks,
    xmlPreviews: xmlFiles,
    iconCount,
    commandCount: CUIX_COMMANDS.length,
    mnlContent: buildSurveyProMnl(group),
    autoToolsLisp: buildSurveyProAutoToolsLisp(),
  };
}

/**
 * Generates a ready-to-extract folder ZIP where SurveyPro.cuix, SurveyPro.mnl,
 * and SurveyPro_AutoTools.lsp sit side-by-side so running CUILOAD once on
 * SurveyPro.cuix automatically loads the Ribbon, MenuBar, and LISP tools.
 */
export async function generateCuiloadBundleZip(menuGroupName = 'SURVEYPRO2025'): Promise<{ blob: Blob; sizeBytes: number }> {
  const cuix = await generateSurveyProCuix(menuGroupName);
  const zip = new JSZip();
  const folder = zip.folder('SurveyPro_CUILOAD')!;

  folder.file('SurveyPro.cuix', await cuix.blob.arrayBuffer());
  folder.file('SurveyPro.mnl', cuix.mnlContent);
  folder.file('SurveyPro_AutoTools.lsp', cuix.autoToolsLisp);
  folder.file(
    'README_CUILOAD.txt',
    `SurveyPro CAD 2025 — One-Step CUILOAD Auto-Load Bundle
======================================================

1. Extract this folder to a permanent location (e.g. C:\\SurveyPro_CUILOAD\\).
   IMPORTANT: Keep SurveyPro.cuix, SurveyPro.mnl, and SurveyPro_AutoTools.lsp together.
2. Open AutoCAD 2025.
3. Run command: CUILOAD
4. Click Browse -> select SurveyPro.cuix -> click Load.
5. AutoCAD AUTOMATICALLY executes SurveyPro.mnl which:
     - Turns ON the classic Menu Bar (MENUBAR = 1) with the "SurveyPro" pull-down menu.
     - Displays the "SurveyPro" Ribbon tab next to Home.
     - Loads SurveyPro_AutoTools.lsp so clicking any tool button runs immediately.
     - Auto-NETLOADs SurveyPro.CAD2025.dll if you copy it into this same folder.
6. Click any tool in the Ribbon or Menu Bar — typing LISP commands is completely optional!

Note: If AutoCAD prompts for trusted locations, add C:\\SurveyPro_CUILOAD\\ under
Options -> Files -> Trusted Locations (or run SECURELOAD once to trust it).
`
  );

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  return { blob, sizeBytes: blob.size };
}
