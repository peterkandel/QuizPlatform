#include <gtk/gtk.h>
#include <signal.h>
#include <string.h>
#include <unistd.h>

static GtkWidget *window,*status,*buttons[4];
static GSubprocess *server;
static GDataInputStream *lines;
static gboolean stopping;

static void show(const char *message) {
    gtk_label_set_text(GTK_LABEL(status),message);
}
static void visit(const char *page) {
    gchar *url=g_strconcat("http://127.0.0.1:8787/",page,NULL);
    if(!gtk_show_uri_on_window(GTK_WINDOW(window),url,GDK_CURRENT_TIME,NULL)) show(url);
    g_free(url);
}
static void command(const char *line) {
    GOutputStream *in=g_subprocess_get_stdin_pipe(server);
    if(!g_output_stream_write_all(in,line,strlen(line),NULL,NULL,NULL))show("Server unavailable.");
}
static gboolean stop(GtkWidget *widget,GdkEvent *event,gpointer arg) {
    if(!server){gtk_main_quit();return TRUE;}
    if(stopping)return TRUE;
    GtkWidget *dialog=gtk_message_dialog_new(GTK_WINDOW(window),GTK_DIALOG_MODAL,GTK_MESSAGE_QUESTION,
        GTK_BUTTONS_YES_NO,"Pause, save and disconnect all devices?");
    int result=gtk_dialog_run(GTK_DIALOG(dialog));
    gtk_widget_destroy(dialog);
    if(result==GTK_RESPONSE_YES && server){
        stopping=TRUE;
        gtk_widget_set_sensitive(window,FALSE);
        command("STOP\n");
        g_output_stream_close(g_subprocess_get_stdin_pipe(server),NULL,NULL);
    }
    return TRUE;
}
static void action(GtkWidget *button,gpointer index) {
    switch(GPOINTER_TO_INT(index)){
        case 0:visit("host");break;
        case 1:visit("screen");break;
        case 2:if(server)command("BACKUP\n");break;
        default:stop(NULL,NULL,NULL);
    }
}
static void receive(GObject *stream,GAsyncResult *result,gpointer user) {
    char *line=g_data_input_stream_read_line_finish(lines,result,NULL,NULL);
    if(!line)return;
    if(g_str_has_prefix(line,"READY ") && server){
        for(int i=0;i<3;i++)gtk_widget_set_sensitive(buttons[i],TRUE);
        show("Server running on port 8787. Keep this window open.");
        visit("host");
    }else show(line);
    g_free(line);
    g_data_input_stream_read_line_async(lines,G_PRIORITY_DEFAULT,NULL,receive,NULL);
}
static void exited(GObject *proc,GAsyncResult *result,gpointer user) {
    gboolean ok=g_subprocess_wait_check_finish(G_SUBPROCESS(proc),result,NULL);
    g_clear_object(&server);
    if(stopping && ok){gtk_main_quit();return;}
    gtk_widget_set_sensitive(window,TRUE);
    for(int i=0;i<3;i++)gtk_widget_set_sensitive(buttons[i],FALSE);
    if(!g_str_has_prefix(gtk_label_get_text(GTK_LABEL(status)),"ERROR "))
        show("Server stopped. Check disk space and port 8787 before restarting.");
}
int main(int argc,char **argv) {
    signal(SIGPIPE,SIG_IGN);
    gtk_init(&argc,&argv);
    window=gtk_window_new(GTK_WINDOW_TOPLEVEL);
    gtk_window_set_title(GTK_WINDOW(window),"QuizPlatform " VERSION);
    gtk_window_set_default_size(GTK_WINDOW(window),500,240);
    gtk_container_set_border_width(GTK_CONTAINER(window),22);
    g_signal_connect(window,"delete-event",G_CALLBACK(stop),NULL);
    GtkWidget *grid=gtk_grid_new();
    gtk_grid_set_column_homogeneous(GTK_GRID(grid),TRUE);
    gtk_grid_set_column_spacing(GTK_GRID(grid),12);
    gtk_grid_set_row_spacing(GTK_GRID(grid),12);
    gtk_container_add(GTK_CONTAINER(window),grid);
    GtkWidget *heading=gtk_label_new(NULL);
    gtk_label_set_markup(GTK_LABEL(heading),"<big><b>QUIZPLATFORM   /   SIGNAL</b></big>");
    gtk_grid_attach(GTK_GRID(grid),heading,0,0,2,1);
    status=gtk_label_new("Starting local server…");
    gtk_label_set_line_wrap(GTK_LABEL(status),TRUE);
    gtk_label_set_max_width_chars(GTK_LABEL(status),52);
    gtk_grid_attach(GTK_GRID(grid),status,0,1,2,1);
    const char *titles[]={"Host desk","Projector","Save backup","Stop and close"};
    for(int i=0;i<4;i++){
        buttons[i]=gtk_button_new_with_label(titles[i]);
        gtk_widget_set_hexpand(buttons[i],TRUE);
        gtk_widget_set_sensitive(buttons[i],i==3);
        gtk_grid_attach(GTK_GRID(grid),buttons[i],i%2,2+i/2,1,1);
        g_signal_connect(buttons[i],"clicked",G_CALLBACK(action),GINT_TO_POINTER(i));
    }
    gtk_widget_show_all(window);
    gchar *self=g_file_read_link("/proc/self/exe",NULL);
    gchar *root=g_path_get_dirname(self);
    gchar *runtime=g_build_filename(root,"node",NULL);
    gchar *code=g_build_filename(root,"App","server.js",NULL);
    gchar *icon=g_build_filename(root,"quizplatform.png",NULL);
    gtk_window_set_icon_from_file(GTK_WINDOW(window),icon,NULL);
    GSubprocessLauncher *launcher=g_subprocess_launcher_new(G_SUBPROCESS_FLAGS_STDIN_PIPE|G_SUBPROCESS_FLAGS_STDOUT_PIPE);
    g_subprocess_launcher_unsetenv(launcher,"NODE_OPTIONS");
    g_subprocess_launcher_unsetenv(launcher,"NODE_PATH");
    server=g_subprocess_launcher_spawn(launcher,NULL,runtime,code,"--desktop",NULL);
    g_object_unref(launcher);
    g_free(icon);g_free(code);g_free(runtime);g_free(root);g_free(self);
    if(!server)show("Cannot start bundled runtime. Reinstall the complete package.");
    else{
        lines=g_data_input_stream_new(g_subprocess_get_stdout_pipe(server));
        g_data_input_stream_read_line_async(lines,G_PRIORITY_DEFAULT,NULL,receive,NULL);
        g_subprocess_wait_check_async(server,NULL,exited,NULL);
    }
    gtk_main();
    g_clear_object(&lines);
    return 0;
}
