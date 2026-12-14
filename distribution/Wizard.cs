using System;
using System.IO;
using System.Drawing;
using System.Diagnostics;
using System.Windows.Forms;
using System.Threading.Tasks;

class Wizard : Form {
    readonly Installation app;
    readonly CheckBox option = new CheckBox();
    readonly Label heading = new Label(), body = new Label();
    readonly Button next = new Button(), cancel = new Button();
    bool working, complete;
    public Wizard(Installation installation) {
        app=installation;
        Text="QuizPlatform Setup";
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        AutoScaleMode=AutoScaleMode.Dpi;
        StartPosition=FormStartPosition.CenterScreen;
        FormBorderStyle=FormBorderStyle.FixedDialog;
        MaximizeBox=false;
        ClientSize=new Size(580,380);
        Font=new Font("Segoe UI",10);
        BackColor=Color.FromArgb(11,29,54);
        ForeColor=Color.White;
        var brand=new Label {Text="QUIZPLATFORM     /     "+Installation.Release,ForeColor=Color.FromArgb(255,202,67),Font=new Font(Font,FontStyle.Bold)};
        brand.SetBounds(30,25,510,28);
        heading.SetBounds(28,62,530,50);
        heading.Font=new Font("Segoe UI",20,FontStyle.Bold);
        heading.Text=app.Exists?"Update or repair QuizPlatform":"Install QuizPlatform";
        body.SetBounds(30,124,520,116);
        body.Text="Install for this Windows account and add a Start menu shortcut.\r\nClose any open copy of QuizPlatform before continuing.\r\n\r\n"+app.DirectoryName;
        option.SetBounds(30,244,510,32);
        option.Text="Create a desktop shortcut";
        option.Checked=app.HasDesktop;
        cancel.SetBounds(252,304,124,46);
        cancel.Text="Cancel";
        cancel.FlatStyle=FlatStyle.Flat;
        cancel.Click+=delegate { Close(); };
        next.SetBounds(390,304,160,46);
        next.Text=app.Exists?"Update / repair":"Install";
        next.FlatStyle=FlatStyle.Flat;
        next.BackColor=brand.ForeColor;
        next.ForeColor=BackColor;
        next.Click+=Continue;
        Controls.AddRange(new Control[]{brand,heading,body,option,cancel,next});
        AcceptButton=next;
        CancelButton=cancel;
        FormClosing+=delegate(object sender,FormClosingEventArgs e){e.Cancel=working;};
    }
    async void Continue(object sender,EventArgs e) {
        if(complete) {
            if(option.Checked) Process.Start(app.Launcher);
            Close();
            return;
        }
        bool shortcut=option.Checked;
        working=true;
        next.Enabled=option.Enabled=cancel.Enabled=false;
        heading.Text="Installing QuizPlatform…";
        body.Text="Preparing the application and offline runtime. Your saved events stay in a separate Data folder.";
        try {
            await Task.Run(()=>app.Install(shortcut));
            complete=true;
            heading.Text="Ready to host";
            body.Text="Open QuizPlatform from the Start menu. Keep its controller open during the show.\r\n\r\nYour quizzes and backups are in\r\n"+Path.Combine(Path.GetDirectoryName(app.DirectoryName),"Data");
            option.Text="Start QuizPlatform";
            option.Checked=true;
            next.Text="Finish";
            cancel.Visible=false;
        } catch(Exception error) {
            heading.Text="Setup could not finish";
            body.Text="Close QuizPlatform, check available disk space and try again.\r\n\r\n"+error.Message;
            next.Text="Retry";
        } finally {
            working=false;
            next.Enabled=option.Enabled=cancel.Enabled=true;
            next.Focus();
        }
    }
}
