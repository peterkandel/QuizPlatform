using System;
using System.IO;
using System.Reflection;
using System.Diagnostics;

class Test {
    static void Main(string[] args) {
        string folder=AppDomain.CurrentDomain.BaseDirectory;
        string setup=Path.GetFullPath(Path.Combine(folder,@"..\windows\QuizPlatform-Windows-Setup.exe"));
        var type=Assembly.LoadFrom(setup).GetType("Installation");
        dynamic app=Activator.CreateInstance(type,Path.Combine(folder,"User profile"),false);
        if(args[0]=="remove") {
            app.Remove();
            if (Directory.Exists(app.DirectoryName)) throw new Exception("Program folder left behind");
            return;
        }
        if ((args[0]=="repair")!=app.Exists) throw new Exception("Unexpected previous installation");
        app.Install(false);
        foreach(string file in new string[]{setup,app.Launcher,Path.Combine(app.DirectoryName,"Uninstall.exe")})
            if(FileVersionInfo.GetVersionInfo(file).ProductVersion!=args[1]) throw new Exception("Incorrect executable version");
    }
}
