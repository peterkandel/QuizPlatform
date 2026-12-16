using System;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Diagnostics;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

public class Installation {
    const string Key = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\QuizPlatform";
    readonly string root;
    readonly string program;
    readonly string menu;
    readonly string desktop;
    readonly bool register;
    public static readonly string Release = FileVersionInfo.GetVersionInfo(typeof(Installation).Assembly.Location).ProductVersion;
    public Installation(string directory, bool shell) {
        root = Path.GetFullPath(directory);
        program = Path.Combine(root,"Program");
        register = shell;
        menu = LinkName(Environment.SpecialFolder.Programs);
        desktop = LinkName(Environment.SpecialFolder.DesktopDirectory);
    }
    string LinkName(Environment.SpecialFolder type) {
        return Path.Combine(Environment.GetFolderPath(type),"QuizPlatform.lnk");
    }
    public string DirectoryName { get {return program;} }
    public string Launcher { get {return Path.Combine(program,"QuizPlatform.exe");} }
    public bool HasDesktop { get {return OwnLink(desktop);} }
    bool OwnLink(string file) {
        if (!register || !File.Exists(file)) return false;
        dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        return String.Equals((string)shell.CreateShortcut(file).TargetPath,Launcher,StringComparison.OrdinalIgnoreCase);
    }
    public bool Exists { get {return File.Exists(Path.Combine(program,"installed.version"));} }
    void Shortcut(string file) {
        if(String.IsNullOrEmpty(Path.GetDirectoryName(file))) throw new IOException("Windows shortcut folder is unavailable.");
        Directory.CreateDirectory(Path.GetDirectoryName(file));
        dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        dynamic link = shell.CreateShortcut(file);
        link.TargetPath = Launcher;
        link.WorkingDirectory = program;
        link.IconLocation = Launcher + ",0";
        link.Save();
    }
    void Register(bool createDesktop) {
        if (!register) return;
        Shortcut(menu);
        if (createDesktop) Shortcut(desktop);
        else if (HasDesktop) File.Delete(desktop);
        using(var key=Registry.CurrentUser.CreateSubKey(Key)) {
            key.SetValue("DisplayName","QuizPlatform");
            key.SetValue("DisplayVersion",Release);
            key.SetValue("DisplayIcon",Launcher);
            key.SetValue("Publisher","QuizPlatform");
            key.SetValue("InstallLocation",program);
            key.SetValue("UninstallString","\""+Path.Combine(program,"Uninstall.exe")+"\"");
            key.SetValue("NoModify",1);
            key.SetValue("NoRepair",1);
        }
    }
    void Unregister() {
        if (!register) return;
        if (OwnLink(menu)) File.Delete(menu);
        if (OwnLink(desktop)) File.Delete(desktop);
        Registry.CurrentUser.DeleteSubKey(Key,false);
    }
    static void CheckFolder(string dir) {
        if (Directory.Exists(dir) && (File.GetAttributes(dir)&FileAttributes.ReparsePoint)!=0)
            throw new IOException("Please use a local folder without redirects.");
    }
    void CheckExisting() {
        CheckFolder(root);
        CheckFolder(program);
        if(File.Exists(Path.Combine(program,"managed.version"))) throw new IOException("Use Windows Installer to maintain this MSI installation. Remove the MSI before using EXE setup.");
        if (!Directory.Exists(program)) return;
        if (!Exists || Directory.Exists(Path.Combine(program,"Data")))
            throw new IOException("An unrecognized installation or Data folder is present. Preserve it before continuing.");
        foreach(string file in new[]{Launcher,Path.Combine(program,@"App\node.exe")}) {
            if (File.Exists(file)) using (File.Open(file,FileMode.Open,FileAccess.ReadWrite,FileShare.None)) {}
        }
    }
    public void Install(bool shortcut) {
        CheckExisting();
        if(register && ((File.Exists(menu) && !OwnLink(menu)) || (shortcut && File.Exists(desktop) && !OwnLink(desktop))))
            throw new IOException("A different QuizPlatform shortcut already exists. Rename it first.");
        Directory.CreateDirectory(root);
        string id=Guid.NewGuid().ToString("N");
        string staging=Path.Combine(root,"Setup-"+id);
        string old=Path.Combine(root,"Previous-"+id);
        string next=Path.Combine(staging,"QuizPlatform");
        bool upgrade=Exists;
        var assembly=typeof(Installation).Assembly;
        try {
            Directory.CreateDirectory(staging);
            using(var stream=assembly.GetManifestResourceStream("Payload"))
            using(var zip=new ZipArchive(stream,ZipArchiveMode.Read)) zip.ExtractToDirectory(staging);
            string exe=Path.Combine(next,"QuizPlatform.exe");
            if (!File.Exists(Path.Combine(next,@"App\node.exe")) || FileVersionInfo.GetVersionInfo(exe).ProductVersion!=Release)
                throw new IOException("Incomplete installation package.");
            if (upgrade && File.Exists(Launcher) && new Version(FileVersionInfo.GetVersionInfo(Launcher).FileVersion)>
                           new Version(FileVersionInfo.GetVersionInfo(exe).FileVersion))
                throw new IOException("A newer version is installed. Keep that version and its data.");
            using(var stream=assembly.GetManifestResourceStream("Removal"))
            using(var output=File.Create(Path.Combine(next,"Uninstall.exe"))) stream.CopyTo(output);
            File.WriteAllText(Path.Combine(next,"installed.version"),Release);
            if (upgrade) Directory.Move(program,old);
            try {
                Directory.Move(next,program);
                Register(shortcut);
            } catch {
                if (Directory.Exists(program)) Directory.Move(program,next);
                if (upgrade) Directory.Move(old,program);
                else Unregister();
                throw;
            }
            if (upgrade) Directory.Delete(old,true);
        } finally {
            if (Directory.Exists(staging)) Directory.Delete(staging,true);
        }
    }
    public void Remove() {
        CheckExisting();
        if (!Exists) return;
        Directory.Delete(program,true);
        Unregister();
    }
    public static Installation Current() {
        string local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        if (String.IsNullOrEmpty(local)) throw new IOException("Sign in with a local Windows profile.");
        return new Installation(Path.Combine(local,"QuizPlatform"),true);
    }
}

static class Entry {
    [STAThread]
    public static int Main(string[] args) {
        bool quiet=Array.IndexOf(args,"/quiet")>=0;
        try {
            Application.EnableVisualStyles();
            Installation app=Installation.Current();
#if REMOVE
            if (Array.IndexOf(args,"/finish")<0) {
                if (!quiet && MessageBox.Show("Remove QuizPlatform and its shortcuts?\n\nQuizzes, settings and backups will stay in your local QuizPlatform\\Data folder.","Uninstall QuizPlatform",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes) return 0;
                string copy=Path.Combine(Path.GetTempPath(),"QuizPlatform-"+Guid.NewGuid().ToString("N")+".exe");
                File.Copy(Application.ExecutablePath,copy);
                Process.Start(new ProcessStartInfo(copy,"/finish "+Process.GetCurrentProcess().Id+(quiet?" /quiet":"")){UseShellExecute=false,WorkingDirectory=Path.GetTempPath()});
                return 0;
            }
            if (args.Length!=2 && args.Length!=3) return 1;
            try {using(var parent=Process.GetProcessById(int.Parse(args[1]))) if(!parent.WaitForExit(15000)) return 1;}
            catch(ArgumentException) {}
#endif
            bool acquired;
            using(var mutex=new Mutex(true,@"Local\QuizPlatform-Setup",out acquired)) {
                if (!acquired) throw new IOException("Another setup window is open.");
#if REMOVE
                app.Remove();
                if(!quiet) MessageBox.Show("QuizPlatform was removed. Your data has been kept.","QuizPlatform");
#else
                if(quiet) app.Install(Array.IndexOf(args,"/desktop")>=0);
                else Application.Run(new Wizard(app));
#endif
            }
            return 0;
        } catch(Exception e) {
            if (!quiet) MessageBox.Show("Close QuizPlatform and retry.\n\n"+e.Message,"QuizPlatform",MessageBoxButtons.OK,MessageBoxIcon.Warning);
            return 1;
        }
    }
}
