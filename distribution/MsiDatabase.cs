using System;
using System.IO;
using System.Runtime.InteropServices;

// Use the Windows Installer automation API installed with Windows.
class Database {
    [DllImport("msi.dll",CharSet=CharSet.Unicode)]
    static extern uint MsiOpenDatabase(string file,IntPtr mode,out uint db);
    [DllImport("msi.dll",CharSet=CharSet.Unicode)]
    static extern uint MsiDatabaseOpenView(uint db,string sql,out uint view);
    [DllImport("msi.dll")] static extern uint MsiViewExecute(uint view,uint args);
    [DllImport("msi.dll")] static extern uint MsiViewFetch(uint view,out uint record);
    [DllImport("msi.dll")] static extern uint MsiRecordReadStream(uint record,uint field,byte[] data,ref uint count);
    static void Check(uint error){if(error!=0)throw new Exception("MSI error "+error);}
    // Separate process so all authoring handles have closed before verification.
    static void Extract(string file) {
        uint db,view,record;
        Check(MsiOpenDatabase(file,IntPtr.Zero,out db));
        Check(MsiDatabaseOpenView(db,"SELECT Data FROM _Streams WHERE Name='quiz.cab'",out view));
        Check(MsiViewExecute(view,0));
        Check(MsiViewFetch(view,out record));
        byte[] buffer=new byte[65536];
        using(var output=File.Create("check.cab")) {
            uint count;
            do {
                count=(uint)buffer.Length;
                Check(MsiRecordReadStream(record,1,buffer,ref count));
                output.Write(buffer,0,(int)count);
            } while(count>0);
        }
    }
    static int Main(string[] args) {
        try {
            if(args.Length==1){Extract(args[0]);return 0;}
            dynamic installer = Activator.CreateInstance(Type.GetTypeFromProgID("WindowsInstaller.Installer"));
            string filename = Path.GetFullPath(args[0]);
            dynamic db = installer.OpenDatabase(filename,3);
            foreach (string table in Directory.GetFiles(".", "*.idt")) {
                Console.WriteLine(table);
                db.Import(Environment.CurrentDirectory,Path.GetFileName(table));
            }
            dynamic view=db.OpenView("INSERT INTO \u0060_Streams\u0060 (\u0060Name\u0060,\u0060Data\u0060) VALUES ('quiz.cab', ?)");
            dynamic rec=installer.CreateRecord(1);
            rec.SetStream(1,Path.GetFullPath("quiz.cab"));
            view.Execute(rec);
            view.Close();
            dynamic info=db.SummaryInformation[20];
            info.Property[1]=1252;
            info.Property[2]="Installation Database";
            info.Property[3]="QuizPlatform "+args[1];
            info.Property[4]="QuizPlatform";
            info.Property[7]="x64;1033";
            info.Property[9]=Guid.NewGuid().ToString("B").ToUpperInvariant();
            info.Property[14]=500;
            info.Property[15]=10;
            info.Property[18]="QuizPlatform release builder";
            info.Persist();
            db.Commit();
            dynamic check=db;
            dynamic signature=check.OpenView("SELECT FileName, MinVersion, MaxVersion, MinSize, MaxSize, MinDate, MaxDate, Languages FROM `Signature` WHERE `Signature`='FindExe'");
            signature.Execute();
            if (signature.Fetch() != null) throw new Exception("FindExe must remain a raw registry search");
            signature.Close();
            dynamic files=check.OpenView("SELECT * FROM \u0060File\u0060");
            files.Execute();
            int count=0;
            while(files.Fetch()!=null) count++;
            if(count!=int.Parse(args[2])) throw new Exception("File inventory mismatch");
            return 0;
        } catch(Exception e) {Console.Error.WriteLine(e.ToString());return 1;}
    }
}
