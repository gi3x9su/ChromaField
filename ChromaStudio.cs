using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Text;
using System.Windows.Forms;
using System.Xml.Serialization;

[assembly: System.Reflection.AssemblyTitle("ChromaField Studio")]
[assembly: System.Reflection.AssemblyVersion("4.0.0.0")]
public class Layer {
    public string Name = "Shape", Shape = "Ellipse", Fill = "#8D9AFF";
    public float X = 256, Y = 256, W = 120, H = 120, Rotation = 0, Opacity = 100;
    public bool Visible = true, Gradient = false;
    public string FillEnd = "#E39BFA", ImageData = "", Text = "Text";
}
public class Project {
    public int Seed = 1042, Size = 512;
    public string Background = "#10152E";
    public bool Transparent = true;
    public List<Layer> Layers = new List<Layer>();
}
public static class Art {
    public static Color ColorOf(string s) { try { return ColorTranslator.FromHtml(s); } catch { return Color.White; } }
    public static string Hex(Color c) { return "#" + c.R.ToString("X2") + c.G.ToString("X2") + c.B.ToString("X2"); }
    public static GraphicsPath Path(Layer l) {
        var p = new GraphicsPath();
        float w = Math.Max(1,l.W), h = Math.Max(1,l.H);
        var pts = new List<PointF>();
        if (l.Shape == "Ellipse") p.AddEllipse(-w/2,-h/2,w,h);
        else if (l.Shape == "Text") {
            using(var font=new FontFamily("Segoe UI")) using(var fmt=new StringFormat()) {
                p.AddString(String.IsNullOrEmpty(l.Text)?"Text":l.Text,font,(int)FontStyle.Bold,100,new PointF(0,0),fmt);
                var b=p.GetBounds(); if(b.Width>0 && b.Height>0) using(var m=new Matrix()) { m.Translate(-b.X-b.Width/2,-b.Y-b.Height/2); m.Scale(w/b.Width,h/b.Height,MatrixOrder.Append); p.Transform(m); }
            }
        }
        else if (l.Shape == "Image" || l.Shape == "Rectangle") p.AddRectangle(new RectangleF(-w/2,-h/2,w,h));
        else if (l.Shape == "Round rect") {
            float r = Math.Min(w,h)*.22f, x=-w/2,y=-h/2;
            p.AddArc(x,y,r*2,r*2,180,90); p.AddArc(x+w-r*2,y,r*2,r*2,270,90);
            p.AddArc(x+w-r*2,y+h-r*2,r*2,r*2,0,90); p.AddArc(x,y+h-r*2,r*2,r*2,90,90); p.CloseFigure();
        } else {
            int count = l.Shape == "Triangle" ? 3 : l.Shape == "Diamond" ? 4 : l.Shape == "Hexagon" ? 6 : l.Shape == "Spark" ? 8 : 10;
            for(int i=0;i<count;i++) {
                double a=-Math.PI/2+i*Math.PI*2/count;
                double r=(l.Shape=="Star" || l.Shape=="Spark") && i%2==1 ? (l.Shape=="Spark" ? .28 : .44) : 1;
                pts.Add(new PointF((float)(Math.Cos(a)*w*.5*r),(float)(Math.Sin(a)*h*.5*r)));
            }
            p.AddPolygon(pts.ToArray());
        }
        using(var m=new Matrix()) { m.Rotate(l.Rotation); m.Translate(l.X,l.Y,MatrixOrder.Append); p.Transform(m); }
        return p;
    }
    public static void Draw(Graphics g, Project p) {
        g.SmoothingMode=SmoothingMode.AntiAlias;
        if(!p.Transparent) using(var b=new SolidBrush(ColorOf(p.Background))) g.FillRectangle(b,0,0,512,512);
        foreach(var l in p.Layers.Where(x=>x.Visible)) using(var path=Path(l)) {
            if(l.Shape=="Image" && !String.IsNullOrEmpty(l.ImageData)) { DrawImage(g,l); continue; }
            var c=ColorOf(l.Fill);
            int alpha=(int)(Math.Max(0,Math.Min(100,l.Opacity))*2.55f);
            if(l.Gradient) {
                var bounds=path.GetBounds(); if(bounds.Width<1 || bounds.Height<1) continue;
                using(var b=new LinearGradientBrush(bounds,Color.FromArgb(alpha,c),Color.FromArgb(alpha,ColorOf(l.FillEnd)),45f)) g.FillPath(b,path);
            } else using(var b=new SolidBrush(Color.FromArgb(alpha,c))) g.FillPath(b,path);
        }
    }
    static void DrawImage(Graphics g,Layer l) {
        using(var ms=new MemoryStream(Convert.FromBase64String(l.ImageData))) using(var image=Image.FromStream(ms)) using(var attr=new ImageAttributes()) {
            var cm=new ColorMatrix(); cm.Matrix33=Math.Max(0,Math.Min(100,l.Opacity))/100f; attr.SetColorMatrix(cm);
            var state=g.Save(); g.TranslateTransform(l.X,l.Y); g.RotateTransform(l.Rotation);
            var rect=new Rectangle((int)(-l.W/2),(int)(-l.H/2),(int)l.W,(int)l.H);
            g.DrawImage(image,rect,0,0,image.Width,image.Height,GraphicsUnit.Pixel,attr); g.Restore(state);
        }
    }
    public static string Svg(Project p) {
        var s=new StringBuilder();
        s.AppendFormat(System.Globalization.CultureInfo.InvariantCulture,"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"{0}\" height=\"{0}\" viewBox=\"0 0 512 512\">",p.Size);
        if(!p.Transparent) s.Append("<rect width=\"512\" height=\"512\" fill=\""+Hex(ColorOf(p.Background))+"\"/>");
        foreach(var l in p.Layers.Where(x=>x.Visible)) using(var path=Path(l)) {
            if(l.Shape=="Image" && !String.IsNullOrEmpty(l.ImageData)) {
                var inv=System.Globalization.CultureInfo.InvariantCulture;
                Func<float,string> num=x=>x.ToString("0.##",inv);
                s.Append("<image xmlns:xlink=\"http://www.w3.org/1999/xlink\" x=\""+num(l.X-l.W/2)+"\" y=\""+num(l.Y-l.H/2)+"\" width=\""+num(l.W)+"\" height=\""+num(l.H)+"\" preserveAspectRatio=\"none\" transform=\"rotate("+num(l.Rotation)+" "+num(l.X)+" "+num(l.Y)+")\" opacity=\""+num(l.Opacity/100)+"\" xlink:href=\"data:image/png;base64,"+l.ImageData+"\"/>"); continue;
            }
            var points=path.PathPoints; var types=path.PathTypes; var d=new StringBuilder();
            Func<float,string> f=x=>x.ToString("0.##",System.Globalization.CultureInfo.InvariantCulture);
            for(int i=0;i<points.Length;i++) {
                int t=types[i]&7;
                if(t==3 && i+2<points.Length) {
                    d.Append("C"+f(points[i].X)+" "+f(points[i].Y)+" "+f(points[i+1].X)+" "+f(points[i+1].Y)+" "+f(points[i+2].X)+" "+f(points[i+2].Y));
                    i+=2;
                } else d.Append((t==0?"M":"L")+f(points[i].X)+" "+f(points[i].Y));
                if((types[i]&128)!=0) d.Append("Z");
            }
            string paint=Hex(ColorOf(l.Fill));
            if(l.Gradient) {
                string id="g"+p.Layers.IndexOf(l);
                s.Append("<defs><linearGradient id=\""+id+"\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\"><stop stop-color=\""+paint+"\"/><stop offset=\"1\" stop-color=\""+Hex(ColorOf(l.FillEnd))+"\"/></linearGradient></defs>");
                paint="url(#"+id+")";
            }
            s.Append("<path d=\""+d+"\" fill=\""+paint+"\" opacity=\""+f(l.Opacity/100)+"\"/>");
        }
        return s.Append("</svg>").ToString();
    }
    public static Bitmap Bitmap(Project p,int size) {
        var b=new Bitmap(size,size,PixelFormat.Format32bppArgb);
        using(var g=Graphics.FromImage(b)) { g.ScaleTransform(size/512f,size/512f); Draw(g,p); }
        return b;
    }
    public static void Ico(Project p,string file) {
        int[] sizes={16,32,48,64,128,256}; var data=new List<byte[]>();
        foreach(int size in sizes) using(var b=Bitmap(p,size)) using(var ms=new MemoryStream()) { b.Save(ms,ImageFormat.Png); data.Add(ms.ToArray()); }
        using(var w=new BinaryWriter(File.Create(file))) {
            w.Write((ushort)0); w.Write((ushort)1); w.Write((ushort)sizes.Length); int offset=6+16*sizes.Length;
            for(int i=0;i<sizes.Length;i++) { w.Write((byte)(sizes[i]%256)); w.Write((byte)(sizes[i]%256)); w.Write((ushort)0); w.Write((ushort)1); w.Write((ushort)32); w.Write(data[i].Length); w.Write(offset); offset+=data[i].Length; }
            foreach(var bytes in data) w.Write(bytes);
        }
    }
    public static Project Generate(int seed,string theme,string palette) {
        var r=new Random(seed); var p=new Project(); p.Seed=seed;
        string[][] palettes={
            new[]{"#10152E","#6EE7CF","#8D9AFF","#E39BFA","#F8C78A"},
            new[]{"#271323","#FF735C","#FFB25E","#E84669","#FFE0A3"},
            new[]{"#081E30","#39B9CB","#5393E8","#83E3E1","#A5BAFC"},
            new[]{"#181A25","#E5E7EF","#A5ADBF","#747D93","#C3C9D7"}};
        int pi=Array.IndexOf(new[]{"Aurora","Ember","Tide","Graphite"},palette); var c=palettes[Math.Max(0,pi)];
        p.Background=c[0]; p.Transparent=false;
        Action<string,float,float,float,float,string,float> add=(shape,x,y,w,h,fill,rot)=>p.Layers.Add(new Layer {Name=shape+" "+(p.Layers.Count+1),Shape=shape,X=x,Y=y,W=w,H=h,Fill=fill,Rotation=rot});
        add("Round rect",256,256,460,460,c[0],0);
        if(theme=="Halftone" || theme=="Ribbon" || theme=="Confetti" || theme=="Rosette") {
            if(theme=="Halftone") {
                for(int y=0;y<7;y++) for(int x=0;x<7;x++) { float z=8+((x+y)/12f)*24; add("Ellipse",116+x*45,116+y*45,z,z,c[1+(x+y)%3],0); }
            } else if(theme=="Ribbon") {
                for(int i=0;i<16;i++) add("Round rect",110+i*19,256,30,180+(float)Math.Sin(i*.45)*70,c[1+i%3],-24+r.Next(8));
            } else if(theme=="Confetti") {
                for(int i=0;i<40;i++) add(i%3==0?"Spark":i%3==1?"Ellipse":"Diamond",95+r.Next(320),95+r.Next(320),12+r.Next(32),12+r.Next(32),c[1+r.Next(4)],r.Next(360));
            } else {
                int count=12+r.Next(7); for(int i=0;i<count;i++) { double a=i*Math.PI*2/count; add("Ellipse",256+(float)Math.Sin(a)*72,256-(float)Math.Cos(a)*72,26,124,c[1+i%3],(float)(a*180/Math.PI)); }
                add("Ellipse",256,256,44,44,c[4],0);
            }
        } else if(theme=="Orbit") {
            add("Ellipse",256,256,250,250,c[2],0); add("Ellipse",256,256,210,210,c[0],0);
            float a=20+r.Next(50); add("Ellipse",256,256,86,86,c[1],0);
            add("Ellipse",256+(float)Math.Cos(a)*114,256+(float)Math.Sin(a)*114,40,40,c[3],0);
            add("Spark",155,150,48,48,c[4],0);
        } else if(theme=="Bloom") {
            int petals=5+r.Next(4); float phase=r.Next(45);
            for(int i=0;i<petals;i++) { double a=(i*360.0/petals+phase)*Math.PI/180;
                add("Ellipse",256+(float)Math.Sin(a)*74,256-(float)Math.Cos(a)*74,63,144,c[1+i%3],(float)(a*180/Math.PI)); }
            add("Ellipse",256,256,64,64,c[4],0);
        } else if(theme=="Prism") {
            add("Diamond",256,246,230,290,c[2],0);
            add("Triangle",220,245,110,215,c[1],0); add("Triangle",288,245,100,195,c[3],0);
            add("Spark",348,143,53,53,c[4],0);
        } else {
            add("Hexagon",256,256,265,265,c[2],r.Next(30));
            add("Hexagon",256,256,205,205,c[0],0);
            add("Spark",256,256,155,155,c[1],r.Next(30));
            add("Ellipse",346,165,32,32,c[4],0);
        }
        for(int i=1;i<p.Layers.Count;i++) {
            var l=p.Layers[i];
            if(i%3!=0) { l.Gradient=true; l.FillEnd=c[1+r.Next(4)]; }
            if(i>1 && theme!="Bloom") { l.Rotation=(l.Rotation+r.Next(-8,9)+360)%360; }
        }
        return p;
    }
}
public class Artboard : Panel {
    public Studio OwnerStudio;
    public float ScaleFactor { get; private set; }
    public PointF Origin { get; private set; }
    bool dragging; PointF start, original;
    public Artboard() { DoubleBuffered=true; BackColor=Color.FromArgb(16,18,28); Cursor=Cursors.Cross; }
    PointF World(Point p) { return new PointF((p.X-Origin.X)/ScaleFactor,(p.Y-Origin.Y)/ScaleFactor); }
    protected override void OnPaint(PaintEventArgs e) {
        base.OnPaint(e); var g=e.Graphics;
        using(var backdrop=new LinearGradientBrush(ClientRectangle,Color.FromArgb(16,18,28),Color.FromArgb(39,29,58),35f)) g.FillRectangle(backdrop,ClientRectangle);
        ScaleFactor=Math.Max(.01f,Math.Min((Width-72)/512f,(Height-72)/512f));
        Origin=new PointF((Width-512*ScaleFactor)/2,(Height-512*ScaleFactor)/2);
        var rect=new RectangleF(Origin.X,Origin.Y,512*ScaleFactor,512*ScaleFactor);
        using(var b=new SolidBrush(Color.FromArgb(24,26,39))) g.FillRectangle(b,rect.X+5,rect.Y+7,rect.Width,rect.Height);
        var save=g.Save(); g.TranslateTransform(Origin.X,Origin.Y); g.ScaleTransform(ScaleFactor,ScaleFactor);
        g.SetClip(new RectangleF(0,0,512,512));
        using(var a=new SolidBrush(Color.FromArgb(53,57,73))) using(var b=new SolidBrush(Color.FromArgb(64,68,85))) {
            g.FillRectangle(a,0,0,512,512);
            for(int y=0;y<512;y+=16) for(int x=0;x<512;x+=16) if((x/16+y/16)%2==0) g.FillRectangle(b,x,y,16,16);
        }
        if(OwnerStudio!=null) {
            Art.Draw(g,OwnerStudio.Document);
            var l=OwnerStudio.Selected;
            if(l!=null && l.Visible) using(var path=Art.Path(l)) using(var pen=new Pen(Color.FromArgb(185,167,255),2/ScaleFactor)) {
                pen.DashStyle=DashStyle.Dash; g.DrawPath(pen,path);
            }
        }
        g.Restore(save);
        using(var pen=new Pen(Color.FromArgb(67,72,92))) g.DrawRectangle(pen,rect.X,rect.Y,rect.Width,rect.Height);
    }
    protected override void OnMouseDown(MouseEventArgs e) {
        base.OnMouseDown(e); if(OwnerStudio==null || e.Button!=MouseButtons.Left || ScaleFactor<=0) return;
        var pt=World(e.Location);
        var l=OwnerStudio.Document.Layers.AsEnumerable().Reverse().FirstOrDefault(x=>{
            if(!x.Visible) return false; using(var path=Art.Path(x)) return path.IsVisible(pt);
        });
        if(l!=null) { OwnerStudio.SelectLayer(l); OwnerStudio.Checkpoint(); start=pt; original=new PointF(l.X,l.Y); dragging=true; Capture=true; }
    }
    protected override void OnMouseMove(MouseEventArgs e) {
        base.OnMouseMove(e); if(!dragging || OwnerStudio.Selected==null) return;
        var pt=World(e.Location); OwnerStudio.Selected.X=Math.Max(-512,Math.Min(1024,original.X+pt.X-start.X));
        OwnerStudio.Selected.Y=Math.Max(-512,Math.Min(1024,original.Y+pt.Y-start.Y));
        OwnerStudio.SyncProperties(); Invalidate();
    }
    protected override void OnMouseUp(MouseEventArgs e) { base.OnMouseUp(e); if(dragging) { dragging=false; Capture=false; } }
}
public partial class Studio : Form {
    public Project Document=Art.Generate(1042,"Spark","Aurora");
    public Layer Selected { get { return selected; } }
    Layer selected;
    readonly Color bg=Color.FromArgb(24,26,39), panel=Color.FromArgb(32,35,51), line=Color.FromArgb(51,55,75), fg=Color.FromArgb(239,239,250), muted=Color.FromArgb(166,173,195), accent=Color.FromArgb(183,165,255);
    Artboard board; ListBox layers; ComboBox theme,palette,shape; NumericUpDown seed,px,py,widthBox,heightBox,rotation,opacity,sizeBox;
    CheckBox visible,transparent,gradient; Button fill,background,fillEnd; Label status; bool syncing;
    Stack<string> undo=new Stack<string>(), redo=new Stack<string>();
    string file;
    static XmlSerializer serializer=new XmlSerializer(typeof(Project));
    string Serialize() { using(var w=new StringWriter()) { serializer.Serialize(w,Document); return w.ToString(); } }
    Project Deserialize(string s) { using(var r=new StringReader(s)) return (Project)serializer.Deserialize(r); }
    public void Checkpoint() { if(undo.Count>=60) { var a=undo.Reverse().Skip(1).ToArray(); undo=new Stack<string>(a); } undo.Push(Serialize()); redo.Clear(); }
    void History(bool back) {
        var from=back?undo:redo; var to=back?redo:undo; if(from.Count==0) return;
        to.Push(Serialize()); Document=Deserialize(from.Pop()); selected=Document.Layers.LastOrDefault(); RefreshAll();
    }
    Label LabelText(string text,int size,Color color) { return new Label {Text=text,Font=new Font("Segoe UI",size),ForeColor=color,AutoSize=true,Margin=new Padding(0,5,0,5)}; }
    Button Btn(string text,Action action,bool primary=false) {
        var b=new Button { Text=text,AutoSize=true,Height=34,MinimumSize=new Size(40,34),FlatStyle=FlatStyle.Flat,
            BackColor=primary?accent:line,ForeColor=primary?bg:fg,Font=new Font("Segoe UI Semibold",9),Margin=new Padding(3),Padding=new Padding(8,0,8,0),Cursor=Cursors.Hand };
        b.FlatAppearance.BorderSize=0; Rounded.Apply(b,10); b.Click+=(s,e)=>Run(action); return b;
    }
    void Run(Action a) { try { a(); } catch(Exception ex) { MessageBox.Show(this,ex.Message,"ChromaField",MessageBoxButtons.OK,MessageBoxIcon.Warning); } }
    FlowLayoutPanel Column() { return new FlowLayoutPanel { FlowDirection=FlowDirection.TopDown,WrapContents=false,AutoScroll=true,Dock=DockStyle.Fill,BackColor=panel,Padding=new Padding(14)}; }
    void AddLabel(FlowLayoutPanel c,string s) { c.Controls.Add(LabelText(s,9,muted)); }
    ComboBox Combo(FlowLayoutPanel c,string[] values) {
        var b=new ComboBox { DropDownStyle=ComboBoxStyle.DropDownList,Width=235,FlatStyle=FlatStyle.Flat,BackColor=bg,ForeColor=fg,Margin=new Padding(0,0,0,7) };
        b.Items.AddRange(values); b.SelectedIndex=0; c.Controls.Add(b); return b;
    }
    NumericUpDown Number(FlowLayoutPanel c,string label,int min,int max,int value,Action<float> change) {
        var row=new FlowLayoutPanel {Width=235,Height=32,WrapContents=false,Margin=new Padding(0,0,0,3)};
        var lab=LabelText(label,9,muted); lab.Width=105; lab.Margin=new Padding(0,5,0,0);
        var n=new NumericUpDown {Minimum=min,Maximum=max,Value=value,Width=112,BackColor=bg,ForeColor=fg,BorderStyle=BorderStyle.FixedSingle};
        n.ValueChanged+=(s,e)=>{if(!syncing) { Checkpoint(); change((float)n.Value); UpdateBoard(); }};
        row.Controls.Add(lab); row.Controls.Add(n); c.Controls.Add(row); return n;
    }
    public Studio() {
        Text="ChromaField Studio 3.0  /  Creative workspace"; MinimumSize=new Size(960,660); Size=new Size(1280,850);
        StartPosition=FormStartPosition.CenterScreen; BackColor=bg; ForeColor=fg; Font=new Font("Segoe UI",10);
        KeyPreview=true; KeyDown+=(s,e)=>{
            if(e.Control && e.KeyCode==Keys.Z) { History(!e.Shift); e.SuppressKeyPress=true; }
            if(e.Control && e.KeyCode==Keys.Y) { History(false); e.SuppressKeyPress=true; }
            if(e.Control && e.KeyCode==Keys.S) { Run(()=>Save(false)); e.SuppressKeyPress=true; }
        };
        var top=new FlowLayoutPanel {Dock=DockStyle.Top,Height=58,BackColor=panel,Padding=new Padding(12,7,8,5),WrapContents=false};
        top.Controls.Add(LabelText("✳  ChromaField",16,accent));
        top.Controls.Add(LabelText("STUDIO",9,muted));
        top.Controls.Add(Btn("Home",()=>ShowHome()));
        top.Controls.Add(Btn("New",()=>{ Checkpoint(); Document=Art.Generate(Environment.TickCount & 0x7fffffff,"Spark","Aurora"); selected=Document.Layers.LastOrDefault(); file=null; RefreshAll(); }));
        top.Controls.Add(Btn("Open",Open)); top.Controls.Add(Btn("Save",()=>Save(false)));
        top.Controls.Add(Btn("Undo",()=>History(true))); top.Controls.Add(Btn("Redo",()=>History(false)));
        top.Controls.Add(Btn("Export SVG",()=>Export("svg"),true)); top.Controls.Add(Btn("PNG",()=>Export("png"))); top.Controls.Add(Btn("ICO",()=>Export("ico")));
        Controls.Add(top);
        var bottom=new Panel {Dock=DockStyle.Bottom,Height=28,BackColor=panel};
        status=LabelText("",9,muted); status.Dock=DockStyle.Fill; status.Padding=new Padding(10,0,0,0); bottom.Controls.Add(status); Controls.Add(bottom);
        var right=new Panel {Dock=DockStyle.Right,Width=274,BackColor=panel}; var inspector=Column(); right.Controls.Add(inspector); Controls.Add(right);
        inspector.Controls.Add(LabelText("Inspector",15,fg)); AddLabel(inspector,"SELECTED LAYER");
        shape=Combo(inspector,new[]{"Ellipse","Rectangle","Round rect","Triangle","Diamond","Hexagon","Spark","Star"});
        shape.SelectedIndexChanged+=(s,e)=>{if(!syncing && selected!=null) {Checkpoint(); selected.Shape=(string)shape.SelectedItem; RefreshAll();}};
        fill=Btn("Fill color",()=>PickColor(false)); inspector.Controls.Add(fill);
        inspector.Controls.Add(Btn("Edit text",EditText));
        gradient=new CheckBox {Text="Linear gradient",ForeColor=fg,AutoSize=true}; inspector.Controls.Add(gradient);
        gradient.CheckedChanged+=(s,e)=>{if(!syncing && selected!=null) {Checkpoint(); selected.Gradient=gradient.Checked; RefreshAll();}};
        fillEnd=Btn("Gradient end",()=>PickColor(false,true)); inspector.Controls.Add(fillEnd);
        px=Number(inspector,"X", -512,1024,256,v=>{if(selected!=null) selected.X=v;});
        py=Number(inspector,"Y", -512,1024,256,v=>{if(selected!=null) selected.Y=v;});
        widthBox=Number(inspector,"Width",1,1024,120,v=>{if(selected!=null) selected.W=v;});
        heightBox=Number(inspector,"Height",1,1024,120,v=>{if(selected!=null) selected.H=v;});
        rotation=Number(inspector,"Rotation",0,360,0,v=>{if(selected!=null) selected.Rotation=v;});
        opacity=Number(inspector,"Opacity %",0,100,100,v=>{if(selected!=null) selected.Opacity=v;});
        visible=new CheckBox {Text="Visible",ForeColor=fg,AutoSize=true}; inspector.Controls.Add(visible);
        visible.CheckedChanged+=(s,e)=>{if(!syncing && selected!=null) {Checkpoint(); selected.Visible=visible.Checked; RefreshAll();}};
        inspector.Controls.Add(LabelText("Layers",14,fg));
        layers=new ListBox {Width=235,Height=145,BackColor=bg,ForeColor=fg,BorderStyle=BorderStyle.FixedSingle,IntegralHeight=false};
        inspector.Controls.Add(layers); layers.SelectedIndexChanged+=(s,e)=>{if(!syncing && layers.SelectedIndex>=0) SelectLayer(Document.Layers[Document.Layers.Count-1-layers.SelectedIndex]);};
        var layerActions=new FlowLayoutPanel {Width=240,Height=74,WrapContents=true,Margin=new Padding(0)};
        layerActions.Controls.Add(Btn("↑",()=>MoveLayer(1))); layerActions.Controls.Add(Btn("↓",()=>MoveLayer(-1)));
        layerActions.Controls.Add(Btn("Copy",Duplicate)); layerActions.Controls.Add(Btn("Delete",DeleteLayer)); inspector.Controls.Add(layerActions);
        AddLabel(inspector,"ARTBOARD"); transparent=new CheckBox {Text="Transparent background",ForeColor=fg,AutoSize=true}; inspector.Controls.Add(transparent);
        transparent.CheckedChanged+=(s,e)=>{if(!syncing) {Checkpoint(); Document.Transparent=transparent.Checked; UpdateBoard();}};
        background=Btn("Background color",()=>PickColor(true)); inspector.Controls.Add(background);
        sizeBox=Number(inspector,"Export size",16,4096,512,v=>Document.Size=(int)v);
        var left=new Panel {Dock=DockStyle.Left,Width=240,BackColor=panel}; var tools=Column(); left.Controls.Add(tools); Controls.Add(left);
        tools.Controls.Add(LabelText("Generative lab",15,fg)); AddLabel(tools,"ICON COLLECTION");
        theme=Combo(tools,new[]{"Spark","Orbit","Bloom","Prism","Halftone","Ribbon","Confetti","Rosette"}); theme.Width=205;
        AddLabel(tools,"COLOR PALETTE"); palette=Combo(tools,new[]{"Aurora","Ember","Tide","Graphite"}); palette.Width=205;
        AddLabel(tools,"SEED"); seed=new NumericUpDown {Minimum=0,Maximum=2147483647,Value=1042,Width=205,BackColor=bg,ForeColor=fg}; tools.Controls.Add(seed);
        tools.Controls.Add(Btn("Generate icon",()=>Generate(false),true)); tools.Controls.Add(Btn("Random variation",()=>Generate(true)));
        tools.Controls.Add(LabelText("Creative assets",14,fg));
        tools.Controls.Add(Btn("Resource library",ResourceLibrary,true)); tools.Controls.Add(Btn("Import image",ImportImage)); tools.Controls.Add(Btn("Add text",AddText));
        tools.Controls.Add(Btn("ChatGPT image prompt",PromptStudio));
        tools.Controls.Add(LabelText("Add shape",14,fg));
        foreach(string name in new[]{"Ellipse","Rectangle","Round rect","Triangle","Diamond","Hexagon","Spark","Star"}) {
            string n=name; tools.Controls.Add(Btn("+ "+n,()=>AddShape(n)));
        }
        board=new Artboard {Dock=DockStyle.Fill,OwnerStudio=this}; Controls.Add(board); board.BringToFront();
        top.BringToFront(); bottom.BringToFront(); right.BringToFront(); left.BringToFront();
        selected=Document.Layers.LastOrDefault(); RefreshAll();
    }
    void UpdateBoard() { board.Invalidate(); status.Text="  CHROMAFIELD STUDIO     •     "+Document.Layers.Count+" layers     •     "+Document.Size+" × "+Document.Size+" px     •     Drag a shape to move it"; }
    public void SyncProperties() {
        syncing=true;
        if(selected!=null) {
            if(shape.Items.Contains(selected.Shape)) shape.SelectedItem=selected.Shape; else shape.SelectedIndex=-1; px.Value=Clamp(selected.X,px); py.Value=Clamp(selected.Y,py);
            widthBox.Value=Clamp(selected.W,widthBox); heightBox.Value=Clamp(selected.H,heightBox);
            rotation.Value=Clamp((selected.Rotation%360+360)%360,rotation); opacity.Value=Clamp(selected.Opacity,opacity);
            visible.Checked=selected.Visible; gradient.Checked=selected.Gradient; fillEnd.Enabled=selected.Gradient; fillEnd.BackColor=Art.ColorOf(selected.FillEnd); fillEnd.ForeColor=Contrast(fillEnd.BackColor); fillEnd.Text="End  "+selected.FillEnd; fill.BackColor=Art.ColorOf(selected.Fill); fill.ForeColor=Contrast(fill.BackColor); fill.Text="Fill  "+selected.Fill;
        }
        syncing=false;
    }
    decimal Clamp(float x,NumericUpDown n) { return Math.Max(n.Minimum,Math.Min(n.Maximum,(decimal)Math.Round(x))); }
    Color Contrast(Color c) { return c.GetBrightness()>.55?bg:Color.White; }
    public void SelectLayer(Layer l) { selected=l; RefreshAll(); }
    void RefreshAll() {
        syncing=true; layers.Items.Clear();
        foreach(var l in Document.Layers.AsEnumerable().Reverse()) layers.Items.Add((l.Visible?"● ":"○ ")+l.Name);
        if(selected!=null && Document.Layers.Contains(selected)) layers.SelectedIndex=Document.Layers.Count-1-Document.Layers.IndexOf(selected);
        else selected=null;
        transparent.Checked=Document.Transparent; sizeBox.Value=Clamp(Document.Size,sizeBox);
        syncing=false; SyncProperties(); UpdateBoard();
    }
    void Generate(bool randomize) {
        if(randomize) seed.Value=new Random(Guid.NewGuid().GetHashCode()).Next(0,int.MaxValue);
        Checkpoint(); Document=Art.Generate((int)seed.Value,(string)theme.SelectedItem,(string)palette.SelectedItem);
        selected=Document.Layers.LastOrDefault(); RefreshAll();
    }
    void AddShape(string s) { Checkpoint(); selected=new Layer {Shape=s,Name=s+" "+(Document.Layers.Count+1),Fill="#B7A5FF"}; Document.Layers.Add(selected); RefreshAll(); }
    void Duplicate() {
        if(selected==null) return; Checkpoint();
        var l=new Layer {Name=selected.Name+" copy",Shape=selected.Shape,Fill=selected.Fill,X=selected.X+12,Y=selected.Y+12,W=selected.W,H=selected.H,Rotation=selected.Rotation,Opacity=selected.Opacity,Visible=selected.Visible,Gradient=selected.Gradient,FillEnd=selected.FillEnd,ImageData=selected.ImageData,Text=selected.Text};
        Document.Layers.Add(l); selected=l; RefreshAll();
    }
    void DeleteLayer() { if(selected==null) return; Checkpoint(); Document.Layers.Remove(selected); selected=Document.Layers.LastOrDefault(); RefreshAll(); }
    void MoveLayer(int d) { if(selected==null) return; int i=Document.Layers.IndexOf(selected), j=i+d; if(j<0||j>=Document.Layers.Count) return; Checkpoint(); Document.Layers.RemoveAt(i); Document.Layers.Insert(j,selected); RefreshAll(); }
    void PickColor(bool back,bool end=false) {
        if(!back && selected==null) return;
        using(var d=new ColorDialog {FullOpen=true,Color=Art.ColorOf(back?Document.Background:end?selected.FillEnd:selected.Fill)}) if(d.ShowDialog(this)==DialogResult.OK) {
            Checkpoint(); if(back) Document.Background=Art.Hex(d.Color); else if(end) selected.FillEnd=Art.Hex(d.Color); else selected.Fill=Art.Hex(d.Color); RefreshAll();
        }
    }
    void Save(bool unused) {
        if(file==null) using(var d=new SaveFileDialog {Filter="Chroma project|*.chroma",DefaultExt="chroma",FileName="Icon.chroma"}) { if(d.ShowDialog(this)!=DialogResult.OK) return; file=d.FileName; }
        File.WriteAllText(file,Serialize()); Recent.Add(file); status.Text="  Project saved: "+Path.GetFileName(file);
    }
    void Open() {
        using(var d=new OpenFileDialog {Filter="Chroma project|*.chroma"}) if(d.ShowDialog(this)==DialogResult.OK) {
            var p=Deserialize(File.ReadAllText(d.FileName)); Recent.Add(d.FileName); Checkpoint(); Document=p; file=d.FileName; selected=p.Layers.LastOrDefault(); RefreshAll();
        }
    }
    void Export(string format) {
        using(var d=new SaveFileDialog {Filter=format.ToUpper()+" image|*."+format,DefaultExt=format,FileName="ChromaIcon."+format}) {
            if(d.ShowDialog(this)!=DialogResult.OK) return;
            if(format=="svg") File.WriteAllText(d.FileName,Art.Svg(Document),Encoding.UTF8);
            else if(format=="ico") Art.Ico(Document,d.FileName);
            else using(var b=Art.Bitmap(Document,Document.Size)) b.Save(d.FileName,ImageFormat.Png);
            status.Text="  Exported "+Path.GetFileName(d.FileName);
        }
    }
}
public static class Program {
    [STAThread] public static void Main(string[] args) {
        if(args.Length>0 && args[0]=="--self-test") {
            foreach(string theme in new[]{"Spark","Orbit","Bloom","Prism","Halftone","Ribbon","Confetti","Rosette"}) {
                var p=Art.Generate(7319,theme,"Ember");
                if(p.Layers.Count<3 || Art.Svg(p)!=Art.Svg(Art.Generate(7319,theme,"Ember"))) throw new Exception("Generation failed");
                using(var b=Art.Bitmap(p,64)) if(b.Width!=64) throw new Exception("Bitmap failed");
            }
            if(args.Length>1) { var p=Art.Generate(7319,"Bloom","Ember"); File.WriteAllText(Path.Combine(args[1],"BloomIcon.svg"),Art.Svg(p)); Art.Ico(p,Path.Combine(args[1],"BloomIcon.ico")); using(var b=Art.Bitmap(p,512)) b.Save(Path.Combine(args[1],"BloomIcon.png"),ImageFormat.Png); }
            using(var ui=new Studio()) { ui.CreateControl(); }
            using(var home=new Welcome()) { home.CreateControl(); }
            var mixed=Art.Generate(10,"Spark","Aurora"); mixed.Layers.Add(new Layer {Shape="Text",Text="Chroma"});
            using(var bmp=Art.Bitmap(mixed,64)) using(var ms=new MemoryStream()) { bmp.Save(ms,ImageFormat.Png); mixed.Layers.Add(new Layer {Shape="Image",ImageData=Convert.ToBase64String(ms.ToArray())}); }
            var xml=new System.Xml.XmlDocument(); xml.LoadXml(Art.Svg(mixed)); using(var bmp=Art.Bitmap(mixed,64)) { if(bmp.Width!=64) throw new Exception("Image layer failed"); }
            Console.WriteLine("All desktop checks passed."); return;
        }
        Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
        using(var home=new Welcome()) { if(home.ShowDialog()!=DialogResult.OK) return; var studio=new Studio(); if(home.ProjectFile!=null) studio.LoadProject(home.ProjectFile); else studio.StartTheme(home.Theme,home.Palette); Application.Run(studio); }
    }
}

