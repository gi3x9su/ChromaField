using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

public static class GlassLauncher {
    [STAThread] public static void Main(string[] args) {
        if(Array.IndexOf(args,"--native")>=0 || Array.IndexOf(args,"--self-test")>=0) { Program.Main(args); return; }
        if(Array.IndexOf(args,"--check-bundle")>=0) {
            using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream("ChromaGlassWorkspace"))
                if(s==null || s.Length<10000) throw new Exception("Workspace bundle missing");
            return;
        }
        try {
            string dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"ChromaField","PrismStudio-4");
            Directory.CreateDirectory(dir);string html=Path.Combine(dir,"studio.html");
            using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream("ChromaGlassWorkspace"))
            using(var f=File.Create(html))s.CopyTo(f);
            string edge=null;
            foreach(var root in new[]{Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)}) {
                string candidate=Path.Combine(root,"Microsoft","Edge","Application","msedge.exe");
                if(File.Exists(candidate)){edge=candidate;break;}
            }
            if(edge!=null) Process.Start(new ProcessStartInfo(edge,"--app=\""+new Uri(html).AbsoluteUri+"\""){UseShellExecute=true});
            else Process.Start(new ProcessStartInfo(html){UseShellExecute=true});
        } catch(Exception e) {
            MessageBox.Show("The optical workspace could not open. The original editor will open instead.\n\n"+e.Message,"ChromaField",MessageBoxButtons.OK,MessageBoxIcon.Information);
            Program.Main(new[]{"--native"});
        }
    }
}
