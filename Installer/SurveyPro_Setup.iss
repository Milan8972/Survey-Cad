; ============================================================================
; SurveyPro CAD 2025 — Production Inno Setup 6 Configuration (GitHub Release)
; Build locally:  Build_Setup_EXE.bat 1.0.0
; Build in CI:    ISCC.exe /DAppVersion=1.0.0 SurveyPro_Setup.iss
; Output:         Output\SurveyPro-CAD-2025-Setup-<version>-win-x64.exe
;
; Deploys:
;   - %APPDATA%\Autodesk\ApplicationPlugins\SurveyProCAD2025.bundle\
;   - %APPDATA%\SurveyProCAD2025\ (mirror + config backup + install log)
;   - AutoCAD 2025 (R25.0) HKCU TRUSTEDPATHS & Support Path registration
;   - Clean uninstaller removing bundle & registry entries safely
; ============================================================================

#ifndef AppVersion
  #define AppVersion "1.0.0"
#endif

#define MyAppName "SurveyPro CAD 2025"
#define MyAppPublisher "SurveyPro Engineering"
#define MyAppURL "https://github.com/your-org/surveypro-cad-2025"
#define BundleDir "{userappdata}\Autodesk\ApplicationPlugins\SurveyProCAD2025.bundle"
#define BundleContents "{userappdata}\Autodesk\ApplicationPlugins\SurveyProCAD2025.bundle\Contents"

[Setup]
AppId={{B83E9120-2025-4C10-9F01-88E0B1A12025}
AppName={#MyAppName}
AppVersion={#AppVersion}
AppVerName={#MyAppName} {#AppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}/issues
AppUpdatesURL={#MyAppURL}/releases
VersionInfoVersion={#AppVersion}.0
VersionInfoProductName={#MyAppName}
DefaultDirName={userappdata}\SurveyProCAD2025
DefaultGroupName={#MyAppName}
OutputDir=Output
OutputBaseFilename=SurveyPro-CAD-2025-Setup-{#AppVersion}-win-x64
Compression=lzma2/ultra64
SolidCompression=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest
DisableProgramGroupPage=yes
CloseApplications=yes
WizardStyle=modern
UninstallDisplayName={#MyAppName} {#AppVersion}
; Optional: place an .ico file next to this .iss and uncomment below
; SetupIconFile=SurveyPro.ico

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Files]
; 1. AutoCAD 2025 ApplicationPlugins .bundle (auto-loads on startup)
Source: "Payload\PackageContents.xml"; DestDir: "{#BundleDir}"; Flags: ignoreversion
Source: "Payload\SurveyPro.cuix"; DestDir: "{#BundleContents}"; Flags: ignoreversion
Source: "Payload\SurveyPro.mnl"; DestDir: "{#BundleContents}"; Flags: ignoreversion
Source: "Payload\SurveyPro_Loader.lsp"; DestDir: "{#BundleContents}"; Flags: ignoreversion
Source: "Payload\SurveyPro_AutoTools.lsp"; DestDir: "{#BundleContents}"; Flags: ignoreversion
Source: "Payload\SurveyPro.CAD2025.dll"; DestDir: "{#BundleContents}"; Flags: ignoreversion skipifsourcedoesntexist
Source: "Payload\sp_*.lsp"; DestDir: "{#BundleContents}"; Flags: ignoreversion skipifsourcedoesntexist

; 2. Mirror copy in %APPDATA%\SurveyProCAD2025 for direct CUILOAD/NETLOAD/APPLOAD
Source: "Payload\SurveyPro.cuix"; DestDir: "{app}"; Flags: ignoreversion
Source: "Payload\SurveyPro.mnl"; DestDir: "{app}"; Flags: ignoreversion
Source: "Payload\SurveyPro_Loader.lsp"; DestDir: "{app}"; Flags: ignoreversion
Source: "Payload\SurveyPro_AutoTools.lsp"; DestDir: "{app}"; Flags: ignoreversion
Source: "Payload\SurveyPro.CAD2025.dll"; DestDir: "{app}"; Flags: ignoreversion skipifsourcedoesntexist
Source: "Payload\sp_*.lsp"; DestDir: "{app}"; Flags: ignoreversion skipifsourcedoesntexist
Source: "Payload\surveypro.config.json"; DestDir: "{app}"; Flags: onlyifdoesntexist

[Icons]
Name: "{group}\Open SurveyPro Folder"; Filename: "{app}"
Name: "{group}\Uninstall {#MyAppName}"; Filename: "{uninstallexe}"

[Code]
const
  AcadR25Key = 'Software\Autodesk\AutoCAD\R25.0';

function IsAutoCadRunning(): Boolean;
var
  WMILocator, WMIService, Processes: Variant;
begin
  Result := False;
  try
    WMILocator := CreateOleObject('WbemScripting.SWbemLocator');
    WMIService := WMILocator.ConnectServer('', 'root\cimv2');
    Processes := WMIService.ExecQuery('SELECT Name FROM Win32_Process WHERE Name="acad.exe"');
    Result := (Processes.Count > 0);
  except
    Result := False;
  end;
end;

function InitializeSetup(): Boolean;
begin
  Result := True;
  if IsAutoCadRunning() then
  begin
    if MsgBox(
      'AutoCAD 2025 (acad.exe) appears to be running.' + #13#10 +
      'Please close AutoCAD before continuing so DLL and CUIX files can be replaced cleanly.' + #13#10#13#10 +
      'Continue anyway?',
      mbConfirmation, MB_YESNO) = IDNO then
      Result := False;
  end;
end;

procedure AppendToDelimitedVar(const RootKey: Integer; const SubKey, ValueName, EntryToAdd: string);
var
  CurrentVal: string;
begin
  CurrentVal := '';
  RegQueryStringValue(RootKey, SubKey, ValueName, CurrentVal);
  if Pos(LowerCase(EntryToAdd), LowerCase(CurrentVal)) = 0 then
  begin
    if (CurrentVal <> '') and (Copy(CurrentVal, Length(CurrentVal), 1) <> ';') then
      CurrentVal := CurrentVal + ';';
    CurrentVal := CurrentVal + EntryToAdd;
    RegWriteStringValue(RootKey, SubKey, ValueName, CurrentVal);
  end;
end;

procedure RemoveFromDelimitedVar(const RootKey: Integer; const SubKey, ValueName, EntryToRemove: string);
var
  CurrentVal, Token, ResultVal: string;
  P: Integer;
begin
  if not RegQueryStringValue(RootKey, SubKey, ValueName, CurrentVal) then Exit;
  ResultVal := '';
  while CurrentVal <> '' do
  begin
    P := Pos(';', CurrentVal);
    if P > 0 then
    begin
      Token := Copy(CurrentVal, 1, P - 1);
      Delete(CurrentVal, 1, P);
    end
    else
    begin
      Token := CurrentVal;
      CurrentVal := '';
    end;
    if (Trim(Token) <> '') and (LowerCase(Trim(Token)) <> LowerCase(Trim(EntryToRemove))) then
    begin
      if ResultVal <> '' then ResultVal := ResultVal + ';';
      ResultVal := ResultVal + Trim(Token);
    end;
  end;
  RegWriteStringValue(RootKey, SubKey, ValueName, ResultVal);
end;

procedure UpdateAutoCadTrustedPaths(const AddMode: Boolean);
var
  SubKeys, Profiles: TArrayOfString;
  I, J: Integer;
  VarsKey, GeneralKey, AppPath, BundlePath: string;
begin
  AppPath := ExpandConstant('{app}');
  BundlePath := ExpandConstant('{#BundleContents}');

  if not RegGetSubkeyNames(HKCU, AcadR25Key, SubKeys) then Exit;
  for I := 0 to GetArrayLength(SubKeys) - 1 do
  begin
    if RegGetSubkeyNames(HKCU, AcadR25Key + '\' + SubKeys[I] + '\Profiles', Profiles) then
    begin
      for J := 0 to GetArrayLength(Profiles) - 1 do
      begin
        VarsKey := AcadR25Key + '\' + SubKeys[I] + '\Profiles\' + Profiles[J] + '\Variables';
        GeneralKey := AcadR25Key + '\' + SubKeys[I] + '\Profiles\' + Profiles[J] + '\General';
        if AddMode then
        begin
          AppendToDelimitedVar(HKCU, VarsKey, 'TRUSTEDPATHS', AppPath);
          AppendToDelimitedVar(HKCU, VarsKey, 'TRUSTEDPATHS', BundlePath);
          AppendToDelimitedVar(HKCU, GeneralKey, 'ACAD', AppPath);
          AppendToDelimitedVar(HKCU, GeneralKey, 'ACAD', BundlePath);
        end
        else
        begin
          RemoveFromDelimitedVar(HKCU, VarsKey, 'TRUSTEDPATHS', AppPath);
          RemoveFromDelimitedVar(HKCU, VarsKey, 'TRUSTEDPATHS', BundlePath);
          RemoveFromDelimitedVar(HKCU, GeneralKey, 'ACAD', AppPath);
          RemoveFromDelimitedVar(HKCU, GeneralKey, 'ACAD', BundlePath);
        end;
      end;
    end;
  end;
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  CfgFile, BackupFile: string;
begin
  if CurStep = ssInstall then
  begin
    CfgFile := ExpandConstant('{app}\surveypro.config.json');
    if FileExists(CfgFile) then
    begin
      BackupFile := ExpandConstant('{app}\surveypro.config.backup.json');
      FileCopy(CfgFile, BackupFile, False);
    end;
  end
  else if CurStep = ssPostInstall then
  begin
    UpdateAutoCadTrustedPaths(True);
  end;
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if CurUninstallStep = usPostUninstall then
  begin
    UpdateAutoCadTrustedPaths(False);
  end;
end;

[UninstallDelete]
Type: filesandordirs; Name: "{#BundleDir}"
