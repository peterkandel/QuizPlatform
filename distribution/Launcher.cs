using System;
using System.Drawing;
using System.IO;
using System.Diagnostics;
using System.Windows.Forms;

class Launcher : Form {
    readonly string root = AppDomain.CurrentDomain.BaseDirectory;
    readonly Label status = new Label();
    readonly Button host = new Button(), screen = new Button(), backup = new Button(), stop = new Button();
    Process server;
    bool stopping, ready;
    const string address = "http://127.0.0.1:8787/";

    [STAThread]
    static void Main() {
        Application.EnableVisualStyles();
        Application.Run(new Launcher());
    }
    Launcher() {
        Text = "QuizPlatform | Signal " + Application.ProductVersion;
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        MaximizeBox = false;
        AutoScaleMode = AutoScaleMode.Dpi;
        ClientSize = new Size(548, 284);
        BackColor = Color.FromArgb(11,29,54);
        ForeColor = Color.White;
        Font = new Font("Segoe UI", 10);
        Label title = new Label();
        title.SetBounds(22,20,500,36);
        title.Text = "QUIZPLATFORM   /   SIGNAL";
        title.Font = new Font("Segoe UI",16,FontStyle.Bold);
        title.ForeColor = Color.FromArgb(255,202,67);
        Controls.Add(title);
        status.SetBounds(24,64,500,70);
        status.Text = "Starting the local server...";
        Controls.Add(status);
        Setup(host, "Host desk", 24, 142, 238, delegate { Open("host"); });
        Setup(screen, "Projector", 276, 142, 248, delegate { Open("screen"); });
        Setup(backup, "Save backup", 24, 202, 238, delegate { Send("BACKUP"); });
        Setup(stop, "Stop and close", 276, 202, 248, delegate { Close(); });
        host.BackColor = Color.FromArgb(255,202,67);
        host.ForeColor = BackColor;
        Shown += delegate { Start(); };
        FormClosing += ClosingApp;
    }
    void Setup(Button b,string label,int x,int y,int width,EventHandler click) {
        b.SetBounds(x,y,width,45);
        b.Text = label;
        b.FlatStyle = FlatStyle.Flat;
        b.BackColor = Color.FromArgb(28,60,94);
        b.FlatAppearance.BorderSize = 0;
        b.Click += click;
        b.Enabled = b == stop;
        Controls.Add(b);
    }
    void Open(string page) {
        foreach (string relative in new[]{@"Google\Chrome\Application\chrome.exe",@"Microsoft\Edge\Application\msedge.exe"})
        foreach (var location in new [] { Environment.SpecialFolder.ProgramFiles, Environment.SpecialFolder.ProgramFilesX86, Environment.SpecialFolder.LocalApplicationData }) {
            string folder=Environment.GetFolderPath(location);
            if (String.IsNullOrEmpty(folder)) continue;
            string browser = Path.Combine(folder,relative);
            if (!File.Exists(browser)) continue;
            try {
                Process.Start(new ProcessStartInfo(browser, "--new-window " + address + page) { UseShellExecute=false });
                return;
            } catch (Exception) { }
        }
        status.Text = "Server running. Open Google Chrome and visit " + address + page;
    }
    void Start() {
        try {
            string app = Path.Combine(root,"App");
            var info = new ProcessStartInfo(Path.Combine(app,"node.exe"),(File.Exists(Path.Combine(root,"installed.version")) || File.Exists(Path.Combine(root,"managed.version")))?"server.js --installed":"server.js --portable");
            info.WorkingDirectory=app;
            info.UseShellExecute=false;
            info.CreateNoWindow=true;
            info.RedirectStandardOutput=true;
            info.RedirectStandardInput=true;
            info.RedirectStandardError=true;
            info.EnvironmentVariables.Remove("NODE_OPTIONS");
            info.EnvironmentVariables.Remove("NODE_PATH");
            server = new Process { StartInfo=info, EnableRaisingEvents=true };
            server.OutputDataReceived += delegate(object sender, DataReceivedEventArgs e) {
                if (e.Data!=null && IsHandleCreated) BeginInvoke((Action)(()=>Report(e.Data)));
            };
            server.ErrorDataReceived += delegate(object sender, DataReceivedEventArgs e) {
                if (e.Data!=null && IsHandleCreated) BeginInvoke((Action)(()=>status.Text="Server warning. Check storage and reopen Host desk to verify the event."));
            };
            server.Start();
            server.BeginOutputReadLine();
            server.BeginErrorReadLine();
            var check = new Timer { Interval=500 };
            check.Tick += delegate {
                if (!server.HasExited) return;
                check.Stop();
                if (stopping && server.ExitCode==0) { Close();return; }
                if (ready || status.Text.StartsWith("Starting") || stopping)
                    status.Text="Server stopped unexpectedly. Close this window and reopen QuizPlatform to recover.";
                ready=host.Enabled=screen.Enabled=backup.Enabled=false;
                stop.Enabled=true;
                stop.Text="Close";
            };
            check.Start();
        } catch(Exception) {
            server=null;
            status.Text="Cannot start the bundled runtime. Extract all files into a writable folder and check App\\node.exe.";
            stop.Text="Close";
        }
    }
    void Report(string line) {
        if (line.StartsWith("READY ")) {
            ready=host.Enabled=screen.Enabled=backup.Enabled=true;
            status.Text="Server running on port 8787. Keep this window open.\r\nUse an extended display for the projector.";
            Open("host");
        } else if(line.StartsWith("BACKUP ")) {
            status.Text="Backup verified in Data\\Backups\\\r\n"+line.Substring(7);
        } else if(line.StartsWith("ERROR ")) status.Text=line.Substring(6);
        else if(line.StartsWith("NOTICE ")) status.Text=line.Substring(7);
    }
    void Send(string command) {
        try {server.StandardInput.WriteLine(command);server.StandardInput.Flush();}
        catch(Exception) {status.Text="Server unavailable. Close and restart QuizPlatform.";}
    }
    void ClosingApp(object sender,FormClosingEventArgs e) {
        if(server==null || server.HasExited) return;
        e.Cancel=true;
        if(stopping) return;
        if(MessageBox.Show("Pause and save the event, then disconnect all devices?",Text,
            MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes) return;
        stopping=true;
        host.Enabled=screen.Enabled=backup.Enabled=stop.Enabled=false;
        status.Text="Saving event and closing...";
        Send("STOP");
    }
}
