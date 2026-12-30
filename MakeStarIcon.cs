using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

public static class MakeStarIcon {
    static GraphicsPath Star() {
        var p=new GraphicsPath();
        p.AddBezier(128,16,142,77,163,101,239,125);
        p.AddBezier(239,125,171,144,146,170,128,241);
        p.AddBezier(128,241,108,173,84,149,17,127);
        p.AddBezier(17,127,84,106,110,80,128,16);p.CloseFigure();return p;
    }
    static void Glint(Graphics g,float x,float y,float r) {
        using(var p=new GraphicsPath()) {
            p.AddBezier(x,y-r,x+r*.15f,y-r*.18f,x+r*.2f,y-r*.14f,x+r,y);
            p.AddBezier(x+r,y,x+r*.2f,y+r*.14f,x+r*.15f,y+r*.18f,x,y+r);
            p.AddBezier(x,y+r,x-r*.15f,y+r*.18f,x-r*.2f,y+r*.14f,x-r,y);
            p.AddBezier(x-r,y,x-r*.2f,y-r*.14f,x-r*.15f,y-r*.18f,x,y-r);p.CloseFigure();
            using(var b=new SolidBrush(Color.FromArgb(245,255,244,201)))g.FillPath(b,p);
        }
    }

    static double Clamp(double x) { return Math.Max(0,Math.Min(1,x)); }
    static double Smooth(double x) { x=Clamp(x);return x*x*(3-2*x); }
    static double[] Bezier(double[] a,double[] b,double[] c,double[] d,double t) {
        double u=1-t;return new[]{u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],
            u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]};
    }
    static Bitmap Draw(int size) {
        double[][] knots={new double[]{128,13},new double[]{239,125},new double[]{128,242},new double[]{16,127},new double[]{128,13}};
        double[][] c1={new double[]{142,76},new double[]{171,144},new double[]{108,173},new double[]{84,106}};
        double[][] c2={new double[]{163,101},new double[]{146,170},new double[]{84,149},new double[]{110,80}};
        var pts=new System.Collections.Generic.List<double[]>();
        for(int k=0;k<4;k++)for(int j=0;j<32;j++)pts.Add(Bezier(knots[k],c1[k],c2[k],knots[k+1],j/32.0));
        var b=new Bitmap(size,size,PixelFormat.Format32bppArgb);
        double pixel=256.0/size;
        for(int yy=0;yy<size;yy++)for(int xx=0;xx<size;xx++) {
            double x=(xx+.5)*pixel,y=(yy+.5)*pixel,dist2=1e9;bool inside=false;
            for(int i=0,j=pts.Count-1;i<pts.Count;j=i++) {
                double ax=pts[j][0],ay=pts[j][1],bx=pts[i][0],by=pts[i][1],vx=bx-ax,vy=by-ay;
                if((ay>y)!=(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
                double t=Clamp(((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy));
                double ex=x-(ax+t*vx),ey=y-(ay+t*vy);dist2=Math.Min(dist2,ex*ex+ey*ey);
            }
            double d=Math.Sqrt(dist2),coverage=Smooth(.5+(inside?d:-d)/pixel);
            if(!inside) {
                double glow=.14*Math.Exp(-d*d/95)+.035*Math.Exp(-d*d/750);
                if(glow> .004)b.SetPixel(xx,yy,Color.FromArgb((int)(255*glow),159,125,255));
                continue;
            }
            // A rounded bevel and convex face reflect broad studio softboxes.
            double bevel=1-Smooth(d/11),dx=(x-128)/112,dy=(y-126)/116;
            double nx=dx*.45,ny=dy*.45;
            double len=Math.Sqrt(dx*dx+dy*dy)+.001;nx+=bevel*dx/len*1.2;ny+=bevel*dy/len*1.2;
            double nz=1,inv=1/Math.Sqrt(nx*nx+ny*ny+nz*nz);nx*=inv;ny*=inv;nz*=inv;
            double light=Clamp(-nx*.48-ny*.58+nz*.55);
            double band=Math.Exp(-Math.Pow((ny+nx*.48+.22)/.13,2))*.85;
            double soft=Math.Exp(-Math.Pow((nx-ny*.55-.28)/.24,2))*.42;
            double core=Math.Exp(-((x-123)*(x-123)+(y-121)*(y-121))/145);
            double warm=Clamp(1-(x*.42+y*.85)/175),cool=Clamp((x*.4+y*.8-90)/150);
            double red=58+95*light+95*warm+35*cool,green=43+73*light+95*warm+36*cool,blue=125+90*light+18*cool;
            double shine=Clamp(band+soft+core*.85);
            red=red*(1-shine)+255*shine;green=green*(1-shine)+251*shine;blue=blue*(1-shine)+235*shine;
            double rim=Math.Exp(-d*d/2.8)*(.5+.5*light);
            red=red*(1-rim)+255*rim;green=green*(1-rim)+245*rim;blue=blue*(1-rim)+214*rim;
            b.SetPixel(xx,yy,Color.FromArgb((int)(255*coverage),(int)(255*Clamp(red/255)),(int)(255*Clamp(green/255)),(int)(255*Clamp(blue/255))));
        }
        using(var g=Graphics.FromImage(b)) {
            g.SmoothingMode=SmoothingMode.AntiAlias;g.ScaleTransform(size/256f,size/256f);
            Glint(g,190,43,17);Glint(g,51,186,10);
        }
        return b;
    }
    public static void Main(string[] args) {
        string dir=args[0];Directory.CreateDirectory(dir);
        using(var b=Draw(256))b.Save(Path.Combine(dir,"glass-star.png"),ImageFormat.Png);
        int[] sizes={16,24,32,48,64,128,256};var frames=new System.Collections.Generic.List<byte[]>();
        foreach(int n in sizes)using(var b=Draw(n))using(var m=new MemoryStream()){b.Save(m,ImageFormat.Png);frames.Add(m.ToArray());}
        using(var w=new BinaryWriter(File.Create(Path.Combine(dir,"glass-star.ico")))) {
            w.Write((ushort)0);w.Write((ushort)1);w.Write((ushort)sizes.Length);int offset=6+16*sizes.Length;
            for(int i=0;i<sizes.Length;i++){w.Write((byte)(sizes[i]%256));w.Write((byte)(sizes[i]%256));w.Write((ushort)0);w.Write((ushort)1);w.Write((ushort)32);w.Write(frames[i].Length);w.Write(offset);offset+=frames[i].Length;}
            foreach(var f in frames)w.Write(f);
        }
    }
}
