using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Windows.Forms;

public static class Recent {
    static string FilePath { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"ChromaField","recent.txt"); } }
    public static string[] Read() {
        try { return File.ReadAllLines(FilePath).Where(File.Exists).Take(8).ToArray(); } catch { return new string[0]; }
    }
    public static void Add(string path) {
        try {
            var all=new[]{path}.Concat(Read().Where(x=>!String.Equals(x,path,StringComparison.OrdinalIgnoreCase))).Take(8);
            Directory.CreateDirectory(Path.GetDirectoryName(FilePath)); File.WriteAllLines(FilePath,all.ToArray());
        } catch { }
    }
}
public static class Rounded {
    public static GraphicsPath Path(Rectangle r,int radius) {
        var p=new GraphicsPath(); int d=Math.Max(2,Math.Min(radius*2,Math.Min(r.Width,r.Height)));
        p.AddArc(r.X,r.Y,d,d,180,90); p.AddArc(r.Right-d,r.Y,d,d,270,90);
        p.AddArc(r.Right-d,r.Bottom-d,d,d,0,90); p.AddArc(r.X,r.Bottom-d,d,d,90,90); p.CloseFigure(); return p;
    }
    public static void Apply(Control c,int radius) {
        Action update=()=>{if(c.Width>2 && c.Height>2) { using(var p=Path(c.ClientRectangle,radius)) { var old=c.Region; c.Region=new Region(p); if(old!=null) old.Dispose(); } }};
        c.Resize+=(s,e)=>update(); update();
    }
}
public class Welcome : Form {
    public string ProjectFile {get;private set;}
    public string Theme {get;private set;}
    public string Palette {get;private set;}
    readonly Color ink=Color.FromArgb(243,240,255), muted=Color.FromArgb(191,190,215);
    Label caption(string t,int size,Color color,FontStyle style=FontStyle.Regular) {
        return new Label {Text=t,Font=new Font("Segoe UI",size,style),ForeColor=color,BackColor=Color.Transparent,AutoSize=true};
    }
    Button card(string text,Action action,Color color) {
        var b=new Button {Text=text,FlatStyle=FlatStyle.Flat,BackColor=color,ForeColor=ink,Font=new Font("Segoe UI Semibold",11),Cursor=Cursors.Hand,Height=44};
        b.FlatAppearance.BorderSize=0; Rounded.Apply(b,15); b.Click+=(s,e)=>action(); return b;
    }
    public Welcome() {
        Text="ChromaField Studio 3.0"; ClientSize=new Size(920,580); MinimumSize=new Size(760,550);
        StartPosition=FormStartPosition.CenterScreen; FormBorderStyle=FormBorderStyle.FixedDialog; MaximizeBox=false; DoubleBuffered=true;
        var header=caption("✳  ChromaField  /  Studio",22,ink,FontStyle.Bold); header.Location=new Point(36,24); Controls.Add(header);
        var sub=caption("CREATIVE WORKSPACE     ·     VERSION 3.0",9,muted,FontStyle.Bold); sub.Location=new Point(39,67); Controls.Add(sub);
        var hero=caption("Your next idea starts here.",31,ink,FontStyle.Bold); hero.Location=new Point(36,100); Controls.Add(hero);
        var desc=caption("Generate a design, import an image, or continue a saved project.",12,muted); desc.Location=new Point(40,158); Controls.Add(desc);
        var heading=caption("Start a collection",15,ink,FontStyle.Bold); heading.Location=new Point(40,211); Controls.Add(heading);
        string[] themes={"Spark","Orbit","Bloom","Prism","Halftone","Ribbon","Confetti","Rosette"};
        var grid=new FlowLayoutPanel {Location=new Point(36,251),Size=new Size(505,204),BackColor=Color.Transparent,WrapContents=true};
        foreach(string t in themes) {
            string name=t;
            var b=card(t,()=>{Theme=name; Palette="Aurora"; DialogResult=DialogResult.OK; Close();},Color.FromArgb(65,53,111));
            using(var thumb=Art.Bitmap(Art.Generate(7319,name,"Aurora"),40)) b.Image=(Image)thumb.Clone();
            b.TextImageRelation=TextImageRelation.ImageAboveText; b.Size=new Size(117,86); b.Margin=new Padding(4,4,4,8); grid.Controls.Add(b);
        }
        Controls.Add(grid);
        var recent=caption("Pick up where you left off",15,ink,FontStyle.Bold); recent.Location=new Point(557,211); Controls.Add(recent);
        var list=new ListBox {Location=new Point(560,253),Size=new Size(320,175),BackColor=Color.FromArgb(37,33,61),ForeColor=ink,BorderStyle=BorderStyle.None,Font=new Font("Segoe UI",11),IntegralHeight=false};
        var files=Recent.Read(); foreach(var f in files) list.Items.Add(Path.GetFileNameWithoutExtension(f));
        if(files.Length==0) list.Items.Add("No saved projects yet");
        list.DoubleClick+=(s,e)=>{if(list.SelectedIndex>=0 && files.Length>0) {ProjectFile=files[list.SelectedIndex]; DialogResult=DialogResult.OK; Close();}};
        Rounded.Apply(list,12); Controls.Add(list);
        var resume=card("Open project",()=>{
            using(var d=new OpenFileDialog {Filter="Chroma project|*.chroma"}) if(d.ShowDialog(this)==DialogResult.OK) {ProjectFile=d.FileName; DialogResult=DialogResult.OK; Close();}
        },Color.FromArgb(82,63,141)); resume.Location=new Point(560,441); resume.Width=170; Controls.Add(resume);
        var footer=caption("VECTOR SHAPES   ·   IMAGE LAYERS   ·   GENERATIVE COLLECTIONS",9,muted,FontStyle.Bold); footer.Location=new Point(40,523); Controls.Add(footer);
        Theme="Spark"; Palette="Aurora";
    }
    protected override void OnPaintBackground(PaintEventArgs e) {
        if(ClientRectangle.Width<1 || ClientRectangle.Height<1) return;
        using(var b=new LinearGradientBrush(ClientRectangle,Color.FromArgb(24,24,47),Color.FromArgb(77,41,99),25f)) e.Graphics.FillRectangle(b,ClientRectangle);
        e.Graphics.SmoothingMode=SmoothingMode.AntiAlias;
        using(var pen=new Pen(Color.FromArgb(40,185,150,255),2)) {
            for(int i=0;i<7;i++) e.Graphics.DrawEllipse(pen,ClientSize.Width-300+i*12,-145+i*12,270-i*24,270-i*24);
        }
    }
}
public partial class Studio {
    public void StartTheme(string t,string p) {
        theme.SelectedItem=t; palette.SelectedItem=p; Document=Art.Generate((int)seed.Value,t,p);
        selected=Document.Layers.LastOrDefault(); RefreshAll();
    }
    public void LoadProject(string path) {
        var p=Deserialize(File.ReadAllText(path)); Checkpoint(); Document=p; file=path;
        selected=p.Layers.LastOrDefault(); Recent.Add(path); RefreshAll();
    }
    void ShowHome() {
        using(var home=new Welcome()) if(home.ShowDialog(this)==DialogResult.OK) {
            if(home.ProjectFile!=null) LoadProject(home.ProjectFile);
            else { Checkpoint(); file=null; StartTheme(home.Theme,home.Palette); }
        }
    }
    void ImportImage() {
        using(var d=new OpenFileDialog {Filter="Images|*.png;*.jpg;*.jpeg;*.bmp;*.gif|All files|*.*"}) if(d.ShowDialog(this)==DialogResult.OK) {
            using(var image=Image.FromFile(d.FileName)) {
                int w=image.Width,h=image.Height;
                if(w>8192 || h>8192) throw new Exception("Please choose an image up to 8192 pixels per side.");
                float scale=Math.Min(1f,2048f/Math.Max(w,h));
                using(var b=new Bitmap(Math.Max(1,(int)(w*scale)),Math.Max(1,(int)(h*scale)),PixelFormat.Format32bppArgb))
                using(var g=Graphics.FromImage(b)) using(var ms=new MemoryStream()) {
                    g.InterpolationMode=InterpolationMode.HighQualityBicubic; g.DrawImage(image,0,0,b.Width,b.Height);
                    b.Save(ms,ImageFormat.Png); string data=Convert.ToBase64String(ms.ToArray());
                    Checkpoint(); float factor=360f/Math.Max(w,h);
                    selected=new Layer {Shape="Image",Name=Path.GetFileName(d.FileName),ImageData=data,W=w*factor,H=h*factor};
                    Document.Layers.Add(selected); RefreshAll();
                }
            }
        }
    }
    string Ask(string title,string initial,bool multiline) {
        using(var dialog=new Form {Text=title,Size=new Size(510,multiline?330:170),StartPosition=FormStartPosition.CenterParent,BackColor=panel,ForeColor=fg,MinimizeBox=false,MaximizeBox=false})
        using(var box=new TextBox {Text=initial,Multiline=multiline,Location=new Point(16,16),Width=465,Height=multiline?190:28,BackColor=bg,ForeColor=fg,ScrollBars=multiline?ScrollBars.Vertical:ScrollBars.None}) {
            dialog.Controls.Add(box);
            var ok=new Button {Text="OK",DialogResult=DialogResult.OK,Location=new Point(310,multiline?220:60),Size=new Size(80,32)};
            var cancel=new Button {Text="Cancel",DialogResult=DialogResult.Cancel,Location=new Point(398,multiline?220:60),Size=new Size(80,32)};
            dialog.Controls.Add(ok); dialog.Controls.Add(cancel); dialog.AcceptButton=ok; dialog.CancelButton=cancel;
            return dialog.ShowDialog(this)==DialogResult.OK?box.Text:null;
        }
    }
    void AddText() {
        string text=Ask("Add text","Your title",false); if(String.IsNullOrWhiteSpace(text)) return;
        Checkpoint(); selected=new Layer {Shape="Text",Name=text,Text=text,Fill="#E39BFA",W=260,H=72};
        Document.Layers.Add(selected); RefreshAll();
    }
    void EditText() {
        if(selected==null || selected.Shape!="Text") { status.Text="  Select a text layer to edit its text."; return; }
        string text=Ask("Edit text",selected.Text,false); if(String.IsNullOrWhiteSpace(text)) return;
        Checkpoint(); selected.Text=text; selected.Name=text; RefreshAll();
    }
    void PromptStudio() {
        string prompt=Ask("ChatGPT image prompt","Create a polished square illustration for an icon. Use a clear silhouette, vibrant gradients, and no text. Make the background transparent.",true);
        if(String.IsNullOrWhiteSpace(prompt)) return;
        Clipboard.SetText(prompt);
        System.Diagnostics.Process.Start("https://chatgpt.com/");
        MessageBox.Show(this,"Prompt copied. Paste it into ChatGPT, save the generated image, then use Import image here.","Image handoff",MessageBoxButtons.OK,MessageBoxIcon.Information);
    }
}
public partial class Studio {
    void ResourceLibrary() {
        string[] names={"Spark","Orbit","Bloom","Prism","Halftone","Ribbon","Confetti","Rosette"};
        using(var dialog=new Form {Text="Resource library  /  Vector collections",Size=new Size(700,470),StartPosition=FormStartPosition.CenterParent,BackColor=panel,ForeColor=fg})
        using(var icons=new ImageList {ImageSize=new Size(112,112),ColorDepth=ColorDepth.Depth32Bit}) {
            foreach(string n in names) using(var b=Art.Bitmap(Art.Generate(7319,n,(string)palette.SelectedItem),112)) icons.Images.Add((Image)b.Clone());
            var view=new ListView {Dock=DockStyle.Fill,View=View.LargeIcon,LargeImageList=icons,BackColor=bg,ForeColor=fg,MultiSelect=false,BorderStyle=BorderStyle.None};
            for(int i=0;i<names.Length;i++) view.Items.Add(new ListViewItem(names[i],i));
            var bar=new Panel {Dock=DockStyle.Bottom,Height=52,BackColor=panel};
            var insert=new Button {Text="Add as editable elements",DialogResult=DialogResult.OK,Width=200,Height=34,Left=12,Top=8};
            Rounded.Apply(insert,10); bar.Controls.Add(insert); dialog.Controls.Add(view); dialog.Controls.Add(bar); bar.BringToFront();
            view.DoubleClick+=(s,e)=>{if(view.SelectedIndices.Count>0) dialog.DialogResult=DialogResult.OK;};
            if(dialog.ShowDialog(this)!=DialogResult.OK || view.SelectedIndices.Count==0) return;
            var motif=Art.Generate((int)seed.Value,names[view.SelectedIndices[0]],(string)palette.SelectedItem);
            Checkpoint();
            foreach(var l in motif.Layers.Skip(1)) {
                l.Name=names[view.SelectedIndices[0]]+" · "+l.Name;
                l.X=256+(l.X-256)*.55f; l.Y=256+(l.Y-256)*.55f; l.W*=.55f; l.H*=.55f;
                Document.Layers.Add(l); selected=l;
            }
            RefreshAll();
        }
    }
}
