using System;
using System.IO;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
using System.IO.Compression;
using System.Runtime.InteropServices;
using System.Collections.Generic;
using System.Web.Script.Serialization;

namespace VintteaLauncher
{
    public class StreamingPlatform
    {
        public string Name { get; set; }
        public string Url { get; set; }
        public string Icon { get; set; }
        public string ColorHex { get; set; }
    }

    public enum VectorIconKind
    {
        None,
        Play,
        Stop,
        Globe,
        QrCode,
        Puzzle,
        Refresh,
        Releases,
        Plus,
        CheckCircle,
        AlertTriangle,
        Wrench,
        Shortcut,
        Copy,
        Close,
        Trash
    }

    static class UiGraphics
    {
        public static GraphicsPath CreateRoundedRect(Rectangle rect, int radius)
        {
            return CreateRoundedRect(new RectangleF(rect.X, rect.Y, rect.Width, rect.Height), (float)radius);
        }

        public static GraphicsPath CreateRoundedRect(RectangleF rect, float radius)
        {
            GraphicsPath path = new GraphicsPath();
            if (radius <= 0f || rect.Width <= 0f || rect.Height <= 0f)
            {
                path.AddRectangle(rect);
                return path;
            }

            float maxDiameter = Math.Min(rect.Width, rect.Height) - 0.5f;
            float d = Math.Min(radius * 2f, maxDiameter);
            if (d <= 0.5f)
            {
                path.AddRectangle(rect);
                return path;
            }

            path.AddArc(rect.X, rect.Y, d, d, 180f, 90f);
            path.AddArc(rect.Right - d, rect.Y, d, d, 270f, 90f);
            path.AddArc(rect.Right - d, rect.Bottom - d, d, d, 0f, 90f);
            path.AddArc(rect.X, rect.Bottom - d, d, d, 90f, 90f);
            path.CloseFigure();
            return path;
        }

        public static Color Blend(Color baseColor, Color tintColor, double amount)
        {
            if (amount < 0) amount = 0;
            if (amount > 1) amount = 1;
            int r = (int)Math.Round(baseColor.R + (tintColor.R - baseColor.R) * amount);
            int g = (int)Math.Round(baseColor.G + (tintColor.G - baseColor.G) * amount);
            int b = (int)Math.Round(baseColor.B + (tintColor.B - baseColor.B) * amount);
            return Color.FromArgb(
                Math.Max(0, Math.Min(255, r)),
                Math.Max(0, Math.Min(255, g)),
                Math.Max(0, Math.Min(255, b))
            );
        }

        public static Color GetContrastTextColor(Color bg)
        {
            double luminance = (0.299 * bg.R + 0.587 * bg.G + 0.114 * bg.B) / 255.0;
            return luminance > 0.62 ? Color.FromArgb(15, 17, 26) : Color.White;
        }

        public static void DrawVectorIcon(Graphics g, VectorIconKind kind, RectangleF bounds, Color color)
        {
            if (kind == VectorIconKind.None) return;

            g.SmoothingMode = SmoothingMode.AntiAlias;
            float cx = bounds.X + bounds.Width / 2f;
            float cy = bounds.Y + bounds.Height / 2f;
            float s = Math.Min(bounds.Width, bounds.Height);

            using (Pen pen = new Pen(color, Math.Max(1.5f, s * 0.13f)))
            using (Brush brush = new SolidBrush(color))
            {
                pen.StartCap = LineCap.Round;
                pen.EndCap = LineCap.Round;
                pen.LineJoin = LineJoin.Round;

                switch (kind)
                {
                    case VectorIconKind.Play:
                    {
                        float r = s * 0.36f;
                        PointF[] pts = new PointF[]
                        {
                            new PointF(cx - r * 0.6f, cy - r),
                            new PointF(cx - r * 0.6f, cy + r),
                            new PointF(cx + r * 0.95f, cy)
                        };
                        g.FillPolygon(brush, pts);
                        break;
                    }
                    case VectorIconKind.Stop:
                    {
                        float r = s * 0.32f;
                        g.FillRectangle(brush, cx - r, cy - r, r * 2f, r * 2f);
                        break;
                    }
                    case VectorIconKind.Plus:
                    {
                        float r = s * 0.33f;
                        g.DrawLine(pen, cx - r, cy, cx + r, cy);
                        g.DrawLine(pen, cx, cy - r, cx, cy + r);
                        break;
                    }
                    case VectorIconKind.Close:
                    {
                        float r = s * 0.28f;
                        g.DrawLine(pen, cx - r, cy - r, cx + r, cy + r);
                        g.DrawLine(pen, cx + r, cy - r, cx - r, cy + r);
                        break;
                    }
                    case VectorIconKind.CheckCircle:
                    {
                        float r = s * 0.38f;
                        g.DrawEllipse(pen, cx - r, cy - r, r * 2f, r * 2f);
                        g.DrawLine(pen, cx - r * 0.42f, cy + r * 0.05f, cx - r * 0.1f, cy + r * 0.38f);
                        g.DrawLine(pen, cx - r * 0.1f, cy + r * 0.38f, cx + r * 0.45f, cy - r * 0.28f);
                        break;
                    }
                    case VectorIconKind.AlertTriangle:
                    {
                        float r = s * 0.4f;
                        PointF[] tri = new PointF[]
                        {
                            new PointF(cx, cy - r),
                            new PointF(cx + r, cy + r * 0.85f),
                            new PointF(cx - r, cy + r * 0.85f)
                        };
                        g.DrawPolygon(pen, tri);
                        g.DrawLine(pen, cx, cy - r * 0.35f, cx, cy + r * 0.2f);
                        g.FillEllipse(brush, cx - 1.2f, cy + r * 0.42f, 2.4f, 2.4f);
                        break;
                    }
                    case VectorIconKind.Globe:
                    {
                        float r = s * 0.38f;
                        g.DrawEllipse(pen, cx - r, cy - r, r * 2f, r * 2f);
                        g.DrawEllipse(pen, cx - r * 0.45f, cy - r, r * 0.9f, r * 2f);
                        g.DrawLine(pen, cx - r, cy, cx + r, cy);
                        break;
                    }
                    case VectorIconKind.QrCode:
                    {
                        float r = s * 0.38f;
                        float q = r * 0.72f;
                        g.DrawRectangle(pen, cx - r, cy - r, q, q);
                        g.DrawRectangle(pen, cx + r - q, cy - r, q, q);
                        g.DrawRectangle(pen, cx - r, cy + r - q, q, q);
                        g.FillRectangle(brush, cx + r * 0.18f, cy + r * 0.18f, q * 0.45f, q * 0.45f);
                        g.FillRectangle(brush, cx + r * 0.58f, cy + r * 0.58f, q * 0.42f, q * 0.42f);
                        break;
                    }
                    case VectorIconKind.Puzzle:
                    {
                        float r = s * 0.34f;
                        // Clean plug / puzzle block shape
                        RectangleF body = new RectangleF(cx - r * 0.78f, cy - r * 0.52f, r * 1.35f, r * 1.35f);
                        g.DrawRectangle(pen, body.X, body.Y, body.Width, body.Height);
                        g.FillEllipse(brush, cx - r * 0.35f, cy - r * 1.05f, r * 0.56f, r * 0.56f);
                        g.FillEllipse(brush, cx + r * 0.48f, cy - r * 0.12f, r * 0.56f, r * 0.56f);
                        break;
                    }
                    case VectorIconKind.Refresh:
                    {
                        float r = s * 0.35f;
                        g.DrawArc(pen, cx - r, cy - r, r * 2f, r * 2f, -35, 290);
                        PointF[] arr = new PointF[]
                        {
                            new PointF(cx + r * 0.96f, cy - r * 0.18f),
                            new PointF(cx + r * 0.34f, cy - r * 0.35f),
                            new PointF(cx + r * 0.78f, cy - r * 0.85f)
                        };
                        g.FillPolygon(brush, arr);
                        break;
                    }
                    case VectorIconKind.Releases:
                    {
                        float r = s * 0.36f;
                        g.DrawRectangle(pen, cx - r, cy - r * 0.55f, r * 2f, r * 1.45f);
                        g.DrawLine(pen, cx - r, cy - r * 0.1f, cx + r, cy - r * 0.1f);
                        g.DrawLine(pen, cx - r * 0.6f, cy - r * 0.9f, cx + r * 0.6f, cy - r * 0.9f);
                        break;
                    }
                    case VectorIconKind.Wrench:
                    {
                        float r = s * 0.36f;
                        g.DrawLine(pen, cx - r * 0.7f, cy + r * 0.7f, cx + r * 0.4f, cy - r * 0.4f);
                        g.DrawArc(pen, cx + r * 0.05f, cy - r * 0.9f, r * 0.85f, r * 0.85f, 120, 250);
                        break;
                    }
                    case VectorIconKind.Shortcut:
                    {
                        float r = s * 0.36f;
                        g.DrawRectangle(pen, cx - r, cy - r, r * 2f, r * 2f);
                        g.DrawLine(pen, cx - r * 0.35f, cy + r * 0.35f, cx + r * 0.45f, cy - r * 0.45f);
                        g.DrawLine(pen, cx + r * 0.05f, cy - r * 0.45f, cx + r * 0.45f, cy - r * 0.45f);
                        g.DrawLine(pen, cx + r * 0.45f, cy - r * 0.45f, cx + r * 0.45f, cy - r * 0.05f);
                        break;
                    }
                    case VectorIconKind.Copy:
                    {
                        float r = s * 0.34f;
                        g.DrawRectangle(pen, cx - r * 0.85f, cy - r * 0.4f, r * 1.25f, r * 1.3f);
                        g.DrawLine(pen, cx - r * 0.35f, cy - r * 0.85f, cx + r * 0.85f, cy - r * 0.85f);
                        g.DrawLine(pen, cx + r * 0.85f, cy - r * 0.85f, cx + r * 0.85f, cy + r * 0.45f);
                        break;
                    }
                    case VectorIconKind.Trash:
                    {
                        float r = s * 0.34f;
                        g.DrawLine(pen, cx - r, cy - r * 0.55f, cx + r, cy - r * 0.55f);
                        g.DrawRectangle(pen, cx - r * 0.7f, cy - r * 0.55f, r * 1.4f, r * 1.45f);
                        g.DrawLine(pen, cx - r * 0.35f, cy - r * 0.9f, cx + r * 0.35f, cy - r * 0.9f);
                        break;
                    }
                }
            }
        }
    }

    public class RoundedCardPanel : Panel
    {
        public int CornerRadius { get; set; }
        public Color FillColor { get; set; }
        public Color BorderColor { get; set; }
        public Color HighlightColor { get; set; }

        public RoundedCardPanel()
        {
            CornerRadius = 14;
            FillColor = Color.FromArgb(19, 23, 36);
            BorderColor = Color.FromArgb(35, 42, 68);
            HighlightColor = Color.FromArgb(48, 57, 90);
            SetStyle(
                ControlStyles.AllPaintingInWmPaint |
                ControlStyles.UserPaint |
                ControlStyles.OptimizedDoubleBuffer |
                ControlStyles.ResizeRedraw |
                ControlStyles.SupportsTransparentBackColor,
                true
            );
            BackColor = Color.Transparent;
        }

        protected override void OnPaintBackground(PaintEventArgs e)
        {
            if (Parent != null)
            {
                using (Brush b = new SolidBrush(Parent.BackColor))
                {
                    e.Graphics.FillRectangle(b, ClientRectangle);
                }
            }
            else
            {
                base.OnPaintBackground(e);
            }
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;

            RectangleF rect = new RectangleF(0.5f, 0.5f, Width - 2f, Height - 2f);
            using (GraphicsPath path = UiGraphics.CreateRoundedRect(rect, CornerRadius))
            using (Brush bgBrush = new SolidBrush(FillColor))
            using (Pen borderPen = new Pen(BorderColor, 1f))
            {
                g.FillPath(bgBrush, path);
                g.DrawPath(borderPen, path);
            }

            if (HighlightColor != Color.Empty && HighlightColor != Color.Transparent)
            {
                using (Pen hiPen = new Pen(HighlightColor, 1f))
                {
                    int inset = Math.Max(8, CornerRadius);
                    if (Width > inset * 2)
                    {
                        g.DrawLine(hiPen, inset, 1, Width - inset, 1);
                    }
                }
            }
        }
    }

    public class ModernButton : Control
    {
        private bool isHovered = false;
        private bool isPressed = false;

        public int CornerRadius { get; set; }
        public Color FillColor { get; set; }
        public Color HoverColor { get; set; }
        public Color BorderColor { get; set; }
        public VectorIconKind IconKind { get; set; }
        public Color IconColor { get; set; }
        public bool ShowStatusDot { get; set; }
        public Color StatusDotColor { get; set; }
        private bool isInteractive = true;
        public bool IsInteractive
        {
            get { return isInteractive; }
            set
            {
                isInteractive = value;
                Cursor = (value && Enabled) ? Cursors.Hand : Cursors.Default;
            }
        }

        public ModernButton()
        {
            CornerRadius = 10;
            FillColor = Color.FromArgb(27, 33, 54);
            HoverColor = Color.FromArgb(37, 45, 72);
            BorderColor = Color.FromArgb(46, 56, 88);
            IconKind = VectorIconKind.None;
            IconColor = Color.Empty;
            StatusDotColor = Color.Empty;
            isInteractive = true;
            Cursor = Cursors.Hand;
            SetStyle(
                ControlStyles.AllPaintingInWmPaint |
                ControlStyles.UserPaint |
                ControlStyles.OptimizedDoubleBuffer |
                ControlStyles.ResizeRedraw |
                ControlStyles.SupportsTransparentBackColor,
                true
            );
            BackColor = Color.Transparent;
            ForeColor = Color.FromArgb(248, 250, 252);
            Font = new Font("Segoe UI", 9.25f, FontStyle.Bold);
        }

        protected override void OnMouseEnter(EventArgs e)
        {
            if (isInteractive)
            {
                isHovered = true;
                Invalidate();
            }
            base.OnMouseEnter(e);
        }

        protected override void OnMouseLeave(EventArgs e)
        {
            isHovered = false;
            isPressed = false;
            Invalidate();
            base.OnMouseLeave(e);
        }

        protected override void OnMouseDown(MouseEventArgs e)
        {
            if (isInteractive && e.Button == MouseButtons.Left && Enabled)
            {
                isPressed = true;
                Invalidate();
            }
            base.OnMouseDown(e);
        }

        protected override void OnMouseUp(MouseEventArgs e)
        {
            isPressed = false;
            Invalidate();
            base.OnMouseUp(e);
        }

        protected override void OnEnabledChanged(EventArgs e)
        {
            Cursor = (isInteractive && Enabled) ? Cursors.Hand : Cursors.Default;
            Invalidate();
            base.OnEnabledChanged(e);
        }

        protected override void OnPaintBackground(PaintEventArgs e)
        {
            if (Parent != null)
            {
                Color parentBg = Parent.BackColor;
                RoundedCardPanel card = Parent as RoundedCardPanel;
                if (card != null) parentBg = card.FillColor;
                using (Brush b = new SolidBrush(parentBg))
                {
                    e.Graphics.FillRectangle(b, ClientRectangle);
                }
            }
            else
            {
                base.OnPaintBackground(e);
            }
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;

            Color bg = FillColor;
            if (!Enabled)
            {
                bg = UiGraphics.Blend(FillColor, Color.FromArgb(19, 23, 36), 0.55);
            }
            else if (isPressed)
            {
                bg = UiGraphics.Blend(FillColor, Color.Black, 0.16);
            }
            else if (isHovered)
            {
                bg = HoverColor != Color.Empty ? HoverColor : UiGraphics.Blend(FillColor, Color.White, 0.10);
            }

            Color border = BorderColor != Color.Empty ? BorderColor : Color.Transparent;
            if (isHovered && Enabled && border != Color.Transparent)
            {
                border = UiGraphics.Blend(border, Color.White, 0.20);
            }

            RectangleF rect = new RectangleF(0.5f, 0.5f, Width - 2f, Height - 2f);
            using (GraphicsPath path = UiGraphics.CreateRoundedRect(rect, CornerRadius))
            using (Brush bgBrush = new SolidBrush(bg))
            {
                g.FillPath(bgBrush, path);
                if (border != Color.Transparent)
                {
                    using (Pen borderPen = new Pen(border, 1f))
                    {
                        g.DrawPath(borderPen, path);
                    }
                }
            }

            Color fg = Enabled ? ForeColor : Color.FromArgb(120, 130, 150);
            Color icColor = IconColor != Color.Empty ? IconColor : fg;
            if (!Enabled) icColor = fg;

            bool hasIcon = IconKind != VectorIconKind.None;
            bool hasDot = ShowStatusDot && StatusDotColor != Color.Empty;
            float iconSize = hasIcon ? 14f : (hasDot ? 8f : 0f);
            float iconGap = (hasIcon || hasDot) ? 8f : 0f;

            string label = Text ?? "";
            using (StringFormat measureFmt = new StringFormat(StringFormat.GenericTypographic))
            {
                measureFmt.FormatFlags |= StringFormatFlags.MeasureTrailingSpaces;
                SizeF textSize = g.MeasureString(label, Font, 1000, measureFmt);
                float totalWidth = iconSize + iconGap + textSize.Width;
                float startX = Math.Max(10f, (Width - totalWidth) / 2f);

                if (hasDot)
                {
                    float dotY = (Height - 8f) / 2f;
                    using (Brush dotBrush = new SolidBrush(StatusDotColor))
                    {
                        g.FillEllipse(dotBrush, startX, dotY, 8f, 8f);
                    }
                    startX += 8f + iconGap;
                }
                else if (hasIcon)
                {
                    float iconY = (Height - iconSize) / 2f;
                    UiGraphics.DrawVectorIcon(g, IconKind, new RectangleF(startX, iconY, iconSize, iconSize), icColor);
                    startX += iconSize + iconGap;
                }

                RectangleF textRect = new RectangleF(startX, 0, Math.Max(10f, Width - startX - 6f), Height);
                using (Brush textBrush = new SolidBrush(fg))
                using (StringFormat sf = new StringFormat(StringFormat.GenericTypographic))
                {
                    sf.Alignment = StringAlignment.Near;
                    sf.LineAlignment = StringAlignment.Center;
                    sf.Trimming = StringTrimming.EllipsisCharacter;
                    sf.FormatFlags = StringFormatFlags.NoWrap;
                    g.DrawString(label, Font, textBrush, textRect, sf);
                }
            }
        }
    }

    public class PlatformTile : Control
    {
        private bool isHovered = false;
        private bool isRemoveHovered = false;
        private Rectangle removeHitRect = Rectangle.Empty;

        public StreamingPlatform Platform { get; set; }
        public Color BrandColor { get; set; }
        public bool AllowRemoveButton { get; set; }
        public bool IsAlreadyAdded { get; set; }
        public event EventHandler RemoveRequested;

        public PlatformTile()
        {
            Cursor = Cursors.Hand;
            SetStyle(
                ControlStyles.AllPaintingInWmPaint |
                ControlStyles.UserPaint |
                ControlStyles.OptimizedDoubleBuffer |
                ControlStyles.ResizeRedraw |
                ControlStyles.SupportsTransparentBackColor,
                true
            );
            BackColor = Color.Transparent;
            Font = new Font("Segoe UI", 9.25f, FontStyle.Bold);
        }

        protected override void OnMouseEnter(EventArgs e)
        {
            isHovered = true;
            Invalidate();
            base.OnMouseEnter(e);
        }

        protected override void OnMouseLeave(EventArgs e)
        {
            isHovered = false;
            isRemoveHovered = false;
            Invalidate();
            base.OnMouseLeave(e);
        }

        protected override void OnMouseMove(MouseEventArgs e)
        {
            if (AllowRemoveButton && !removeHitRect.IsEmpty)
            {
                bool hit = removeHitRect.Contains(e.Location);
                if (hit != isRemoveHovered)
                {
                    isRemoveHovered = hit;
                    Invalidate();
                }
            }
            base.OnMouseMove(e);
        }

        protected override void OnClick(EventArgs e)
        {
            if (AllowRemoveButton && !removeHitRect.IsEmpty)
            {
                Point localPos = PointToClient(Cursor.Position);
                if (removeHitRect.Contains(localPos))
                {
                    if (RemoveRequested != null) RemoveRequested(this, EventArgs.Empty);
                    return;
                }
            }
            base.OnClick(e);
        }

        protected override void OnPaintBackground(PaintEventArgs e)
        {
            if (Parent != null)
            {
                Color parentBg = Parent.BackColor;
                if (parentBg == Color.Transparent && Parent.Parent != null)
                {
                    RoundedCardPanel card = Parent.Parent as RoundedCardPanel;
                    parentBg = card != null ? card.FillColor : Parent.Parent.BackColor;
                }
                using (Brush b = new SolidBrush(parentBg))
                {
                    e.Graphics.FillRectangle(b, ClientRectangle);
                }
            }
            else
            {
                base.OnPaintBackground(e);
            }
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;

            Color cardDark = Color.FromArgb(19, 23, 36);
            Color fill = isHovered
                ? UiGraphics.Blend(cardDark, BrandColor, 0.34)
                : UiGraphics.Blend(cardDark, BrandColor, 0.20);
            Color border = isHovered
                ? BrandColor
                : UiGraphics.Blend(cardDark, BrandColor, 0.65);

            Rectangle rect = new Rectangle(0, 0, Width - 1, Height - 1);
            using (GraphicsPath path = UiGraphics.CreateRoundedRect(rect, 12))
            using (Brush bgBrush = new SolidBrush(fill))
            using (Pen borderPen = new Pen(border, isHovered ? 1.5f : 1.1f))
            {
                g.FillPath(bgBrush, path);
                g.DrawPath(borderPen, path);
            }

            // Left vibrant brand color strip inside card
            Rectangle accentPill = new Rectangle(5, 8, 4, Height - 16);
            using (GraphicsPath pillPath = UiGraphics.CreateRoundedRect(accentPill, 2))
            using (Brush pillBrush = new SolidBrush(BrandColor))
            {
                g.FillPath(pillBrush, pillPath);
            }

            // Brand circular badge with emblem
            int badgeSize = 28;
            int badgeX = 14;
            int badgeY = (Height - badgeSize) / 2;
            Rectangle badgeRect = new Rectangle(badgeX, badgeY, badgeSize, badgeSize);
            using (Brush badgeBrush = new SolidBrush(BrandColor))
            {
                g.FillEllipse(badgeBrush, badgeRect);
            }

            DrawPlatformEmblem(g, badgeRect, Platform, UiGraphics.GetContrastTextColor(BrandColor));

            int rightReserve = 10;
            if (AllowRemoveButton && isHovered)
            {
                rightReserve = 26;
                removeHitRect = new Rectangle(Width - 24, (Height - 18) / 2, 18, 18);
                Color xBg = isRemoveHovered ? Color.FromArgb(239, 68, 68) : Color.FromArgb(45, 52, 74);
                using (Brush xb = new SolidBrush(xBg))
                {
                    g.FillEllipse(xb, removeHitRect);
                }
                UiGraphics.DrawVectorIcon(
                    g,
                    VectorIconKind.Close,
                    new RectangleF(removeHitRect.X + 4, removeHitRect.Y + 4, 10, 10),
                    Color.White
                );
            }
            else
            {
                removeHitRect = Rectangle.Empty;
            }

            if (IsAlreadyAdded)
            {
                rightReserve = 28;
                UiGraphics.DrawVectorIcon(
                    g,
                    VectorIconKind.CheckCircle,
                    new RectangleF(Width - 24, (Height - 14) / 2f, 14, 14),
                    Color.FromArgb(16, 185, 129)
                );
            }

            string title = Platform != null ? Platform.Name : "";
            RectangleF textRect = new RectangleF(badgeX + badgeSize + 9, 0, Math.Max(20, Width - (badgeX + badgeSize + 9) - rightReserve), Height);
            using (Brush textBrush = new SolidBrush(Color.FromArgb(248, 250, 252)))
            using (StringFormat sf = new StringFormat())
            {
                sf.Alignment = StringAlignment.Near;
                sf.LineAlignment = StringAlignment.Center;
                sf.Trimming = StringTrimming.EllipsisCharacter;
                sf.FormatFlags = StringFormatFlags.NoWrap;
                g.DrawString(title, Font, textBrush, textRect, sf);
            }
        }

        private void DrawPlatformEmblem(Graphics g, Rectangle rect, StreamingPlatform plat, Color fg)
        {
            string key = ((plat != null ? plat.Name : "") + " " + (plat != null ? plat.Url : "")).ToLowerInvariant();
            float cx = rect.X + rect.Width / 2f;
            float cy = rect.Y + rect.Height / 2f;

            if (key.Contains("crunchyroll"))
            {
                // Crunchyroll-inspired crescent / eye emblem
                using (Brush b = new SolidBrush(fg))
                using (Brush inner = new SolidBrush(BrandColor))
                {
                    g.FillEllipse(b, cx - 7f, cy - 7f, 14f, 14f);
                    g.FillEllipse(inner, cx - 2.5f, cy - 4.5f, 9f, 9f);
                }
                return;
            }

            if (key.Contains("youtube") || key.Contains("mercado") || key.Contains("prime") || key.Contains("amazon"))
            {
                // Play triangle emblem
                float r = rect.Width * 0.23f;
                PointF[] pts = new PointF[]
                {
                    new PointF(cx - r * 0.55f, cy - r * 0.95f),
                    new PointF(cx - r * 0.55f, cy + r * 0.95f),
                    new PointF(cx + r * 0.95f, cy)
                };
                using (Brush b = new SolidBrush(fg))
                {
                    g.FillPolygon(b, pts);
                }
                return;
            }

            if (key.Contains("spotify"))
            {
                using (Pen p = new Pen(fg, 1.8f))
                {
                    p.StartCap = LineCap.Round;
                    p.EndCap = LineCap.Round;
                    g.DrawArc(p, cx - 7, cy - 4, 14, 8, 200, 140);
                    g.DrawArc(p, cx - 5, cy - 1, 10, 6, 200, 140);
                    g.DrawArc(p, cx - 3.5f, cy + 2, 7, 4, 200, 140);
                }
                return;
            }

            // Crisp bold initial letter
            string letter = "W";
            if (plat != null && !string.IsNullOrEmpty(plat.Name))
            {
                letter = plat.Name.Trim().Substring(0, 1).ToUpperInvariant();
            }
            using (Font f = new Font("Segoe UI", 10.5f, FontStyle.Bold))
            using (Brush b = new SolidBrush(fg))
            using (StringFormat sf = new StringFormat())
            {
                sf.Alignment = StringAlignment.Center;
                sf.LineAlignment = StringAlignment.Center;
                g.DrawString(letter, f, b, new RectangleF(rect.X, rect.Y - 0.5f, rect.Width, rect.Height), sf);
            }
        }
    }

    static class Program
    {
        public const string SingleInstanceMutexName = "Local\\VintteaLauncher_SingleInstance_Mutex";
        public const string ShowWindowEventName = "Local\\VintteaLauncher_ShowWindow_Event";

        [DllImport("user32.dll")]
        private static extern bool SetProcessDPIAware();

        [STAThread]
        static void Main()
        {
            bool createdNew = false;
            using (Mutex singleInstanceMutex = new Mutex(true, SingleInstanceMutexName, out createdNew))
            {
                if (!createdNew)
                {
                    try
                    {
                        using (EventWaitHandle showEvent = EventWaitHandle.OpenExisting(ShowWindowEventName))
                        {
                            showEvent.Set();
                        }
                    }
                    catch { }
                    return;
                }

                try
                {
                    if (Environment.OSVersion.Version.Major >= 6)
                    {
                        SetProcessDPIAware();
                    }
                }
                catch { }

                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);

                // Enable TLS 1.2 for modern GitHub API HTTPS requests
                try
                {
                    ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072; // Tls12
                }
                catch { }

                Application.Run(new MainForm());
                GC.KeepAlive(singleInstanceMutex);
            }
        }
    }

    public class MainForm : Form
    {
        [DllImport("user32.dll")]
        private static extern IntPtr SendMessage(IntPtr hWnd, int Msg, IntPtr wParam, IntPtr lParam);
        private const int EM_LINESCROLL = 0x00B6;

        // App metadata
        public static string CurrentVersion
        {
            get
            {
                try
                {
                    string exeDir = Path.GetDirectoryName(typeof(MainForm).Assembly.Location) ?? AppDomain.CurrentDomain.BaseDirectory;
                    string packagePath = Path.Combine(exeDir, "package.json");
                    Match versionMatch = Regex.Match(File.ReadAllText(packagePath), "\\\"version\\\"\\s*:\\s*\\\"([^\\\"]+)\\\"");
                    if (versionMatch.Success) return versionMatch.Groups[1].Value;
                }
                catch { }

                return "0.0.0";
            }
        }
        public const string GitHubRepo = "nehuenmattea/Vinttea";

        // Unified Design Palette
        private readonly Color BgDark = Color.FromArgb(11, 13, 20);
        private readonly Color CardBg = Color.FromArgb(19, 23, 36);
        private readonly Color CardBorder = Color.FromArgb(35, 42, 68);
        private readonly Color SurfaceSubtle = Color.FromArgb(14, 17, 27);
        private readonly Color ButtonDark = Color.FromArgb(27, 33, 54);
        private readonly Color ButtonDarkHover = Color.FromArgb(37, 45, 72);
        private readonly Color ButtonDarkBorder = Color.FromArgb(46, 56, 88);
        private readonly Color AccentIndigo = Color.FromArgb(129, 140, 248);
        private readonly Color AccentIndigoBg = Color.FromArgb(79, 70, 229);
        private readonly Color AccentRose = Color.FromArgb(255, 51, 102);
        private readonly Color AccentGreen = Color.FromArgb(16, 185, 129);
        private readonly Color AccentRed = Color.FromArgb(239, 68, 68);
        private readonly Color AccentAmber = Color.FromArgb(245, 158, 11);
        private readonly Color TextPrimary = Color.FromArgb(248, 250, 252);
        private readonly Color TextMuted = Color.FromArgb(148, 163, 184);

        // Layout constants (centered 640px client area, 20px margin, 600px cards)
        private const int ClientWidthPx = 640;
        private const int OuterMarginPx = 20;
        private const int CardWidthPx = 600;
        private const int CardPadPx = 16;
        private const int InnerWidthPx = 568; // 600 - 16*2

        // State
        private string appDir;
        private Process serverProcess = null;
        private System.Windows.Forms.Timer statusTimer;
        private NotifyIcon trayIcon;
        private ContextMenuStrip trayMenu;
        private ToolTip uiToolTip;
        private EventWaitHandle showWindowEvent;
        private volatile bool isExiting = false;

        [DllImport("user32.dll")]
        private static extern bool SetForegroundWindow(IntPtr hWnd);

        // UI Controls
        private Panel mainContainer;
        private Panel headerPanel;
        private ModernButton btnDiagnostics;
        private RoundedCardPanel platformsCard;
        private Panel platformsGridHost;
        private ModernButton btnOpenAddPlatform;

        private RoundedCardPanel serverCard;
        private ModernButton serverStatusPill;
        private Label lblLocalUrlValue;
        private Label lblNetworkUrlValue;
        private Label lblClientsValue;
        private ModernButton btnStartStopServer;
        private ModernButton btnOpenBrowser;
        private ModernButton btnShowQR;
        private ModernButton btnExtensionFolder;

        private RoundedCardPanel updateCard;
        private Label lblUpdateStatus;
        private Label lblUpdateProgress;
        private ProgressBar updateProgressBar;
        private ModernButton btnCheckUpdates;
        private ModernButton btnOpenReleases;

        private RoundedCardPanel logCard;
        private Panel logInnerBox;
        private ModernButton btnToggleLog;
        private ModernButton btnClearLog;
        private TextBox txtLog;
        private bool isLogExpanded = true;

        private string displayedVersion = CurrentVersion;
        private bool updateInProgress;
        private bool isUpdatePanelExpanded = false;

        // Platform Management
        private List<StreamingPlatform> activePlatforms = new List<StreamingPlatform>();

        private readonly StreamingPlatform[] CatalogPlatforms = new StreamingPlatform[]
        {
            new StreamingPlatform { Name = "Crunchyroll", Url = "https://www.crunchyroll.com", Icon = "CR", ColorHex = "#ff640a" },
            new StreamingPlatform { Name = "YouTube", Url = "https://www.youtube.com", Icon = "YT", ColorHex = "#ff0000" },
            new StreamingPlatform { Name = "YouTube Music", Url = "https://music.youtube.com", Icon = "YM", ColorHex = "#ff0033" },
            new StreamingPlatform { Name = "Netflix", Url = "https://www.netflix.com", Icon = "NF", ColorHex = "#e50914" },
            new StreamingPlatform { Name = "Spotify", Url = "https://open.spotify.com", Icon = "SP", ColorHex = "#1db954" },
            new StreamingPlatform { Name = "Prime Video", Url = "https://www.primevideo.com", Icon = "PV", ColorHex = "#00a8e1" },
            new StreamingPlatform { Name = "Mercado Play", Url = "https://play.mercadolibre.com.ar", Icon = "MP", ColorHex = "#ffe600" },
            new StreamingPlatform { Name = "Max (HBO Max)", Url = "https://www.max.com", Icon = "MX", ColorHex = "#3b5bff" },
            new StreamingPlatform { Name = "Disney+", Url = "https://www.disneyplus.com", Icon = "D+", ColorHex = "#1d4ed8" },
            new StreamingPlatform { Name = "Twitch", Url = "https://www.twitch.tv", Icon = "TW", ColorHex = "#9146ff" },
            new StreamingPlatform { Name = "Apple TV+", Url = "https://tv.apple.com", Icon = "AT", ColorHex = "#d4d4d8" },
            new StreamingPlatform { Name = "Paramount+", Url = "https://www.paramountplus.com", Icon = "P+", ColorHex = "#0064ff" }
        };

        public MainForm()
        {
            appDir = Path.GetDirectoryName(typeof(MainForm).Assembly.Location) ?? AppDomain.CurrentDomain.BaseDirectory;
            InitializeComponent();
            RemoveObsoleteFiles();
            CheckRequirements();
            ReflowLayout();

            statusTimer = new System.Windows.Forms.Timer();
            statusTimer.Interval = 2500;
            statusTimer.Tick += (s, e) => PollServerStatus();
            statusTimer.Start();
        }

        private void RemoveObsoleteFiles()
        {
            string[] obsoleteFiles = { "Vinttea.bat", "Vinttea.exe.old" };
            foreach (string fileName in obsoleteFiles)
            {
                try
                {
                    string path = Path.Combine(appDir, fileName);
                    if (File.Exists(path)) File.Delete(path);
                }
                catch { }
            }
        }

        private void InitializeComponent()
        {
            this.Text = "Vinttea - Control Remoto para PC";
            this.ClientSize = new Size(ClientWidthPx, 754);
            this.FormBorderStyle = FormBorderStyle.FixedSingle;
            this.MaximizeBox = false;
            this.StartPosition = FormStartPosition.CenterScreen;
            this.BackColor = BgDark;
            this.ForeColor = TextPrimary;
            this.Font = new Font("Segoe UI", 9.25f, FontStyle.Regular);

            uiToolTip = new ToolTip();

            // Try load icon
            string iconPath = Path.Combine(appDir, "Vinttea.ico");
            if (File.Exists(iconPath))
            {
                try { this.Icon = new Icon(iconPath); } catch { }
            }

            // System Tray Menu & Icon
            trayMenu = new ContextMenuStrip();
            trayMenu.Items.Add("Abrir Panel de Control", null, (s, e) => RestoreFromTray());
            trayMenu.Items.Add("Estado del Sistema...", null, (s, e) => ShowDiagnosticDialog());
            trayMenu.Items.Add("Iniciar Servidor", null, (s, e) => StartServer());
            trayMenu.Items.Add("Detener Servidor", null, (s, e) => StopServer());
            trayMenu.Items.Add("Abrir Control Web", null, (s, e) => OpenWebRemote());
            trayMenu.Items.Add("-");
            trayMenu.Items.Add("Salir de Vinttea", null, (s, e) => ExitApplication());

            trayIcon = new NotifyIcon();
            trayIcon.Text = "Vinttea - Control Remoto";
            trayIcon.Icon = this.Icon ?? SystemIcons.Application;
            trayIcon.ContextMenuStrip = trayMenu;
            trayIcon.Visible = true;
            trayIcon.DoubleClick += (s, e) => RestoreFromTray();

            this.Resize += (s, e) =>
            {
                if (this.WindowState == FormWindowState.Minimized)
                {
                    this.Hide();
                    trayIcon.ShowBalloonTip(1800, "Vinttea", "El servidor sigue funcionando en segundo plano.", ToolTipIcon.Info);
                }
            };

            StartSingleInstanceListener();

            // Main Container
            mainContainer = new Panel();
            mainContainer.Dock = DockStyle.Fill;
            mainContainer.BackColor = BgDark;
            mainContainer.AutoScroll = true;
            this.Controls.Add(mainContainer);

            // 1. Header Panel (600px wide centered at x=20)
            headerPanel = new Panel();
            headerPanel.Size = new Size(CardWidthPx, 62);
            headerPanel.Location = new Point(OuterMarginPx, 14);
            headerPanel.BackColor = BgDark;
            headerPanel.Paint += HeaderPanel_Paint;
            mainContainer.Controls.Add(headerPanel);

            btnDiagnostics = new ModernButton();
            btnDiagnostics.Text = "Estado: Listo";
            btnDiagnostics.Location = new Point(366, 16);
            btnDiagnostics.Size = new Size(156, 30);
            btnDiagnostics.CornerRadius = 15;
            btnDiagnostics.FillColor = Color.FromArgb(16, 42, 36);
            btnDiagnostics.HoverColor = Color.FromArgb(22, 56, 48);
            btnDiagnostics.BorderColor = AccentGreen;
            btnDiagnostics.ForeColor = AccentGreen;
            btnDiagnostics.ShowStatusDot = true;
            btnDiagnostics.StatusDotColor = AccentGreen;
            btnDiagnostics.Font = new Font("Segoe UI", 8.5f, FontStyle.Bold);
            btnDiagnostics.Click += (s, e) => ShowDiagnosticDialog();
            uiToolTip.SetToolTip(btnDiagnostics, "Ver requisitos del sistema, estado y acceso directo");
            headerPanel.Controls.Add(btnDiagnostics);

            // 2. Streaming Platforms Card
            platformsCard = CreateCardPanel(OuterMarginPx, 86, CardWidthPx, 166);
            mainContainer.Controls.Add(platformsCard);

            Label lblPlatformsTitle = new Label();
            lblPlatformsTitle.Text = "ACCESOS RÁPIDOS A PLATAFORMAS";
            lblPlatformsTitle.Font = new Font("Segoe UI", 8f, FontStyle.Bold);
            lblPlatformsTitle.ForeColor = AccentIndigo;
            lblPlatformsTitle.Location = new Point(CardPadPx, 16);
            lblPlatformsTitle.AutoSize = true;
            platformsCard.Controls.Add(lblPlatformsTitle);

            btnOpenAddPlatform = CreateModernButton("Agregar", CardWidthPx - CardPadPx - 110, 11, 110, 28, AccentIndigoBg, Color.White, VectorIconKind.Plus);
            btnOpenAddPlatform.CornerRadius = 8;
            btnOpenAddPlatform.BorderColor = AccentIndigo;
            btnOpenAddPlatform.HoverColor = Color.FromArgb(99, 102, 241);
            btnOpenAddPlatform.Font = new Font("Segoe UI", 8.5f, FontStyle.Bold);
            btnOpenAddPlatform.Click += (s, e) => ShowAddPlatformDialog();
            platformsCard.Controls.Add(btnOpenAddPlatform);

            platformsGridHost = new Panel();
            platformsGridHost.Location = new Point(CardPadPx, 48);
            platformsGridHost.Size = new Size(InnerWidthPx, 106);
            platformsGridHost.AutoScroll = true;
            platformsGridHost.BackColor = CardBg;
            platformsCard.Controls.Add(platformsGridHost);

            LoadPlatforms();
            RenderPlatformTiles();

            // 3. Server Control Card
            serverCard = CreateCardPanel(OuterMarginPx, 264, CardWidthPx, 250);
            mainContainer.Controls.Add(serverCard);

            Label lblServerHeader = new Label();
            lblServerHeader.Text = "SERVIDOR DE CONTROL REMOTO";
            lblServerHeader.Font = new Font("Segoe UI", 8f, FontStyle.Bold);
            lblServerHeader.ForeColor = AccentIndigo;
            lblServerHeader.Location = new Point(0, 12);
            lblServerHeader.Size = new Size(CardWidthPx, 16);
            lblServerHeader.TextAlign = ContentAlignment.MiddleCenter;
            serverCard.Controls.Add(lblServerHeader);

            serverStatusPill = new ModernButton();
            serverStatusPill.Location = new Point((CardWidthPx - 300) / 2, 34);
            serverStatusPill.Size = new Size(300, 30);
            serverStatusPill.CornerRadius = 14;
            serverStatusPill.IsInteractive = false;
            serverStatusPill.FillColor = Color.FromArgb(44, 20, 26);
            serverStatusPill.HoverColor = serverStatusPill.FillColor;
            serverStatusPill.BorderColor = AccentRed;
            serverStatusPill.ForeColor = AccentRed;
            serverStatusPill.ShowStatusDot = true;
            serverStatusPill.StatusDotColor = AccentRed;
            serverStatusPill.Font = new Font("Segoe UI", 9f, FontStyle.Bold);
            serverStatusPill.Text = "SERVIDOR DETENIDO";
            serverCard.Controls.Add(serverStatusPill);

            // Centered 3-column Info Strip
            RoundedCardPanel infoStrip = new RoundedCardPanel();
            infoStrip.Location = new Point(CardPadPx, 74);
            infoStrip.Size = new Size(InnerWidthPx, 58);
            infoStrip.CornerRadius = 10;
            infoStrip.FillColor = SurfaceSubtle;
            infoStrip.BorderColor = Color.FromArgb(30, 36, 56);
            infoStrip.HighlightColor = Color.Empty;
            infoStrip.Paint += (s, e) =>
            {
                using (Pen divPen = new Pen(Color.FromArgb(32, 40, 62), 1f))
                {
                    e.Graphics.DrawLine(divPen, 189, 10, 189, 48);
                    e.Graphics.DrawLine(divPen, 378, 10, 378, 48);
                }
            };
            serverCard.Controls.Add(infoStrip);

            AddInfoColumn(infoStrip, 0, 189, "PC LOCAL", "http://localhost:9876", TextPrimary, out lblLocalUrlValue, () =>
            {
                Clipboard.SetText("http://localhost:9876");
                Log("[Info] Dirección local copiada al portapapeles.");
            });

            AddInfoColumn(infoStrip, 189, 189, "CELULAR (WIFI)", "http://127.0.0.1:9876", AccentIndigo, out lblNetworkUrlValue, () =>
            {
                Clipboard.SetText(lblNetworkUrlValue.Text);
                Log("[Info] Dirección WiFi copiada: " + lblNetworkUrlValue.Text);
            });

            AddInfoColumn(infoStrip, 378, 190, "CONECTADOS", "Esperando inicio...", TextMuted, out lblClientsValue, null);

            // 2x2 symmetric button grid (278 + 12 + 278 = 568 = InnerWidthPx)
            int colW = 278;
            int col2X = CardPadPx + colW + 12;

            btnStartStopServer = CreateModernButton("INICIAR SERVIDOR", CardPadPx, 144, colW, 44, AccentGreen, Color.White, VectorIconKind.Play);
            btnStartStopServer.HoverColor = Color.FromArgb(20, 205, 145);
            btnStartStopServer.BorderColor = Color.FromArgb(52, 211, 153);
            btnStartStopServer.Font = new Font("Segoe UI", 10f, FontStyle.Bold);
            btnStartStopServer.Click += (s, e) => ToggleServer();
            serverCard.Controls.Add(btnStartStopServer);

            btnOpenBrowser = CreateModernButton("Abrir Control Web", col2X, 144, colW, 44, ButtonDark, TextPrimary, VectorIconKind.Globe);
            btnOpenBrowser.IconColor = AccentIndigo;
            btnOpenBrowser.Click += (s, e) => OpenWebRemote();
            serverCard.Controls.Add(btnOpenBrowser);

            btnShowQR = CreateModernButton("Conectar Celular (QR)", CardPadPx, 198, colW, 38, ButtonDark, TextPrimary, VectorIconKind.QrCode);
            btnShowQR.IconColor = AccentIndigo;
            btnShowQR.Click += (s, e) => ShowQrDialog();
            serverCard.Controls.Add(btnShowQR);

            btnExtensionFolder = CreateModernButton("Extensión de Navegador", col2X, 198, colW, 38, ButtonDark, TextPrimary, VectorIconKind.Puzzle);
            btnExtensionFolder.IconColor = AccentIndigo;
            btnExtensionFolder.Click += (s, e) => OpenExtensionSetup();
            serverCard.Controls.Add(btnExtensionFolder);

            // 4. Updates & GitHub Card
            updateCard = CreateCardPanel(OuterMarginPx, 526, CardWidthPx, 104);
            mainContainer.Controls.Add(updateCard);

            Label lblUpdateTitle = new Label();
            lblUpdateTitle.Text = "ACTUALIZACIONES Y GITHUB";
            lblUpdateTitle.Font = new Font("Segoe UI", 8f, FontStyle.Bold);
            lblUpdateTitle.ForeColor = AccentIndigo;
            lblUpdateTitle.Location = new Point(CardPadPx, 14);
            lblUpdateTitle.AutoSize = true;
            updateCard.Controls.Add(lblUpdateTitle);

            lblUpdateStatus = new Label();
            lblUpdateStatus.Text = string.Format("Versión v{0}  •  {1}", displayedVersion, GitHubRepo);
            lblUpdateStatus.Location = new Point(220, 14);
            lblUpdateStatus.Size = new Size(CardWidthPx - CardPadPx - 220, 16);
            lblUpdateStatus.TextAlign = ContentAlignment.MiddleRight;
            lblUpdateStatus.Font = new Font("Segoe UI", 8.25f, FontStyle.Regular);
            lblUpdateStatus.ForeColor = TextMuted;
            updateCard.Controls.Add(lblUpdateStatus);

            lblUpdateProgress = new Label();
            lblUpdateProgress.Location = new Point(CardPadPx, 40);
            lblUpdateProgress.Size = new Size(InnerWidthPx, 18);
            lblUpdateProgress.ForeColor = TextMuted;
            lblUpdateProgress.Visible = false;
            updateCard.Controls.Add(lblUpdateProgress);

            updateProgressBar = new ProgressBar();
            updateProgressBar.Location = new Point(CardPadPx, 62);
            updateProgressBar.Size = new Size(InnerWidthPx, 10);
            updateProgressBar.Visible = false;
            updateCard.Controls.Add(updateProgressBar);

            btnCheckUpdates = CreateModernButton("Buscar Actualizaciones", CardPadPx, 48, colW, 38, Color.FromArgb(30, 36, 64), AccentIndigo, VectorIconKind.Refresh);
            btnCheckUpdates.BorderColor = Color.FromArgb(67, 78, 128);
            btnCheckUpdates.HoverColor = Color.FromArgb(38, 46, 82);
            btnCheckUpdates.Click += (s, e) => CheckForUpdates(true);
            updateCard.Controls.Add(btnCheckUpdates);

            btnOpenReleases = CreateModernButton("Ver Releases en GitHub", col2X, 48, colW, 38, ButtonDark, TextPrimary, VectorIconKind.Releases);
            btnOpenReleases.IconColor = TextMuted;
            btnOpenReleases.Font = new Font("Segoe UI", 9f, FontStyle.Bold);
            btnOpenReleases.Click += (s, e) => Process.Start("https://github.com/" + GitHubRepo + "/releases");
            updateCard.Controls.Add(btnOpenReleases);

            // 5. Real-Time Activity Log Card
            logCard = CreateCardPanel(OuterMarginPx, 642, CardWidthPx, 104);
            mainContainer.Controls.Add(logCard);

            Label lblLogTitle = new Label();
            lblLogTitle.Text = "REGISTRO DE ACTIVIDAD";
            lblLogTitle.Location = new Point(CardPadPx, 11);
            lblLogTitle.AutoSize = true;
            lblLogTitle.ForeColor = TextMuted;
            lblLogTitle.Font = new Font("Segoe UI", 8f, FontStyle.Bold);
            logCard.Controls.Add(lblLogTitle);

            btnClearLog = CreateModernButton("Limpiar", CardWidthPx - CardPadPx - 148, 7, 68, 22, ButtonDark, TextMuted, VectorIconKind.None);
            btnClearLog.CornerRadius = 6;
            btnClearLog.Font = new Font("Segoe UI", 7.75f, FontStyle.Bold);
            btnClearLog.Click += (s, e) => { txtLog.Clear(); txtLog.ScrollBars = ScrollBars.None; Log("Registro limpiado."); };
            logCard.Controls.Add(btnClearLog);

            btnToggleLog = CreateModernButton("Ocultar", CardWidthPx - CardPadPx - 74, 7, 74, 22, ButtonDark, TextMuted, VectorIconKind.None);
            btnToggleLog.CornerRadius = 6;
            btnToggleLog.Font = new Font("Segoe UI", 7.75f, FontStyle.Bold);
            btnToggleLog.Click += (s, e) =>
            {
                isLogExpanded = !isLogExpanded;
                btnToggleLog.Text = isLogExpanded ? "Ocultar" : "Mostrar";
                ReflowLayout();
            };
            logCard.Controls.Add(btnToggleLog);

            logInnerBox = new Panel();
            logInnerBox.Location = new Point(CardPadPx, 34);
            logInnerBox.Size = new Size(InnerWidthPx, 58);
            logInnerBox.BackColor = BgDark;
            logInnerBox.Padding = new Padding(8, 6, 8, 6);
            logCard.Controls.Add(logInnerBox);

            txtLog = new TextBox();
            txtLog.Dock = DockStyle.Fill;
            txtLog.Multiline = true;
            txtLog.ReadOnly = true;
            txtLog.ScrollBars = ScrollBars.None;
            txtLog.BackColor = BgDark;
            txtLog.ForeColor = Color.FromArgb(160, 174, 192);
            txtLog.Font = new Font("Consolas", 8.25f);
            txtLog.BorderStyle = BorderStyle.None;
            txtLog.MouseWheel += (s, e) =>
            {
                int lines = (e.Delta > 0) ? -2 : 2;
                SendMessage(txtLog.Handle, EM_LINESCROLL, IntPtr.Zero, (IntPtr)lines);
            };
            logInnerBox.MouseWheel += (s, e) =>
            {
                int lines = (e.Delta > 0) ? -2 : 2;
                SendMessage(txtLog.Handle, EM_LINESCROLL, IntPtr.Zero, (IntPtr)lines);
            };
            logInnerBox.Controls.Add(txtLog);

            Log("Panel de control de Vinttea v" + CurrentVersion + " inicializado.");
        }

        private void AddInfoColumn(Control parent, int x, int width, string caption, string initialValue, Color valueColor, out Label valueLabel, Action onClick)
        {
            Label lblCap = new Label();
            lblCap.Text = caption;
            lblCap.Location = new Point(x + 6, 10);
            lblCap.Size = new Size(width - 12, 14);
            lblCap.TextAlign = ContentAlignment.MiddleCenter;
            lblCap.ForeColor = TextMuted;
            lblCap.Font = new Font("Segoe UI", 7.25f, FontStyle.Bold);
            parent.Controls.Add(lblCap);

            valueLabel = new Label();
            valueLabel.Text = initialValue;
            valueLabel.Location = new Point(x + 6, 26);
            valueLabel.Size = new Size(width - 12, 22);
            valueLabel.TextAlign = ContentAlignment.MiddleCenter;
            valueLabel.ForeColor = valueColor;
            valueLabel.Font = new Font("Segoe UI", 8.75f, FontStyle.Bold);
            if (onClick != null)
            {
                valueLabel.Cursor = Cursors.Hand;
                uiToolTip.SetToolTip(valueLabel, "Clic para copiar al portapapeles");
                valueLabel.Click += (s, e) => onClick();
            }
            parent.Controls.Add(valueLabel);
        }

        private RoundedCardPanel CreateCardPanel(int x, int y, int width, int height)
        {
            RoundedCardPanel p = new RoundedCardPanel();
            p.Location = new Point(x, y);
            p.Size = new Size(width, height);
            p.FillColor = CardBg;
            p.BorderColor = CardBorder;
            p.HighlightColor = Color.FromArgb(46, 55, 88);
            return p;
        }

        private ModernButton CreateModernButton(string text, int x, int y, int width, int height, Color bg, Color fg, VectorIconKind icon)
        {
            ModernButton btn = new ModernButton();
            btn.Text = text;
            btn.Location = new Point(x, y);
            btn.Size = new Size(width, height);
            btn.FillColor = bg;
            btn.HoverColor = UiGraphics.Blend(bg, Color.White, 0.09);
            btn.BorderColor = ButtonDarkBorder;
            btn.ForeColor = fg;
            btn.IconKind = icon;
            return btn;
        }

        private void ReflowLayout()
        {
            if (platformsCard == null || serverCard == null || updateCard == null || logCard == null) return;

            int y = platformsCard.Bottom + 12;

            serverCard.Location = new Point(OuterMarginPx, y);
            y = serverCard.Bottom + 12;

            if (isUpdatePanelExpanded)
            {
                updateCard.Height = 144;
                lblUpdateProgress.Location = new Point(CardPadPx, 40);
                lblUpdateProgress.Size = new Size(InnerWidthPx, 18);
                updateProgressBar.Location = new Point(CardPadPx, 62);
                updateProgressBar.Size = new Size(InnerWidthPx, 10);
                btnCheckUpdates.Location = new Point(CardPadPx, 88);
                btnOpenReleases.Location = new Point(CardPadPx + 290, 88);
            }
            else
            {
                updateCard.Height = 104;
                btnCheckUpdates.Location = new Point(CardPadPx, 48);
                btnOpenReleases.Location = new Point(CardPadPx + 290, 48);
            }

            updateCard.Location = new Point(OuterMarginPx, y);
            y = updateCard.Bottom + 12;

            logCard.Location = new Point(OuterMarginPx, y);
            if (isLogExpanded)
            {
                logCard.Height = 112;
                logInnerBox.Visible = true;
                logInnerBox.Size = new Size(InnerWidthPx, 64);
            }
            else
            {
                logCard.Height = 36;
                logInnerBox.Visible = false;
            }

            int desiredClientHeight = logCard.Bottom + 16;
            int maxHeight = Screen.FromControl(this).WorkingArea.Height - 40;
            this.ClientSize = new Size(ClientWidthPx, Math.Min(desiredClientHeight, maxHeight));
        }

        private void HeaderPanel_Paint(object sender, PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;

            // Squircle Vinttea emblem on the left
            Rectangle logoRect = new Rectangle(0, 10, 42, 42);
            using (GraphicsPath logoPath = UiGraphics.CreateRoundedRect(logoRect, 11))
            using (LinearGradientBrush logoBg = new LinearGradientBrush(logoRect, Color.FromArgb(28, 33, 52), Color.FromArgb(14, 17, 27), 45f))
            using (Pen logoBorder = new Pen(AccentIndigo, 1.4f))
            {
                g.FillPath(logoBg, logoPath);
                g.DrawPath(logoBorder, logoPath);
            }

            // Stylized V + play accent inside emblem
            using (LinearGradientBrush vBrush = new LinearGradientBrush(logoRect, AccentRose, Color.FromArgb(168, 85, 247), 90f))
            using (GraphicsPath vPath = new GraphicsPath())
            {
                vPath.AddPolygon(new PointF[]
                {
                    new PointF(11f, 21f),
                    new PointF(21f, 41f),
                    new PointF(31f, 21f),
                    new PointF(26f, 21f),
                    new PointF(21f, 32f),
                    new PointF(16f, 21f)
                });
                g.FillPath(vBrush, vPath);
            }

            using (Brush playBrush = new SolidBrush(Color.White))
            {
                g.FillPolygon(playBrush, new PointF[]
                {
                    new PointF(19.5f, 23.5f),
                    new PointF(19.5f, 29.5f),
                    new PointF(24.5f, 26.5f)
                });
            }

            // Header Title & Subtitle
            using (Font titleFont = new Font("Segoe UI", 18.5f, FontStyle.Bold))
            using (Brush logoBrush = new SolidBrush(Color.White))
            {
                g.DrawString("Vinttea", titleFont, logoBrush, 52, 6);
            }

            using (Font subFont = new Font("Segoe UI", 8.75f, FontStyle.Regular))
            using (Brush subBrush = new SolidBrush(TextMuted))
            {
                g.DrawString("Control remoto de streaming para PC", subFont, subBrush, 54, 37);
            }

            // Version Pill Badge aligned cleanly to right edge (600)
            string verText = "v" + displayedVersion;
            using (Font verFont = new Font("Segoe UI", 8.5f, FontStyle.Bold))
            {
                SizeF sz = g.MeasureString(verText, verFont);
                int pillW = Math.Max(64, (int)Math.Ceiling(sz.Width) + 22);
                Rectangle pillRect = new Rectangle(headerPanel.Width - pillW, 16, pillW, 30);

                // Keep diagnostics pill aligned right next to version pill
                int diagTargetX = pillRect.X - btnDiagnostics.Width - 10;
                if (btnDiagnostics.Left != diagTargetX)
                {
                    btnDiagnostics.Left = diagTargetX;
                }

                using (GraphicsPath pillPath = UiGraphics.CreateRoundedRect(pillRect, 15))
                using (Brush pillBg = new SolidBrush(ButtonDark))
                using (Pen pillPen = new Pen(ButtonDarkBorder, 1f))
                using (Brush pillFg = new SolidBrush(AccentIndigo))
                using (StringFormat sf = new StringFormat())
                {
                    sf.Alignment = StringAlignment.Center;
                    sf.LineAlignment = StringAlignment.Center;
                    g.FillPath(pillBg, pillPath);
                    g.DrawPath(pillPen, pillPath);
                    g.DrawString(verText, verFont, pillFg, pillRect, sf);
                }
            }
        }

        private void Log(string message)
        {
            if (txtLog == null || txtLog.IsDisposed) return;
            if (txtLog.InvokeRequired)
            {
                txtLog.Invoke(new Action<string>(Log), message);
                return;
            }
            string time = DateTime.Now.ToString("HH:mm:ss");
            txtLog.AppendText(string.Format("[{0}] {1}\r\n", time, message));
        }

        // ==========================================
        // 1. REQUISITOS DEL ENTORNO
        // ==========================================
        private bool isNodeInstalled = false;
        private bool isPnpmInstalled = false;
        private bool isProjectBuilt = false;
        private bool isExtensionBuilt = false;

        private void CheckRequirements()
        {
            string nodePath = FindExecutable("node.exe");
            isNodeInstalled = !string.IsNullOrEmpty(nodePath);

            string pnpmPath = FindExecutable("pnpm.cmd") ?? FindExecutable("pnpm");
            isPnpmInstalled = !string.IsNullOrEmpty(pnpmPath);

            string serverDist = Path.Combine(appDir, @"packages\server\dist\index.cjs");
            if (!File.Exists(serverDist))
            {
                serverDist = Path.Combine(appDir, @"packages\server\dist\index.js");
            }
            isProjectBuilt = File.Exists(serverDist);

            string extManifest = Path.Combine(appDir, @"packages\extension\.output\chrome-mv3\manifest.json");
            isExtensionBuilt = File.Exists(extManifest);

            if (btnDiagnostics != null)
            {
                if (isNodeInstalled && isProjectBuilt)
                {
                    btnDiagnostics.Text = "Sistema listo";
                    btnDiagnostics.ForeColor = AccentGreen;
                    btnDiagnostics.FillColor = Color.FromArgb(16, 42, 36);
                    btnDiagnostics.HoverColor = Color.FromArgb(22, 56, 48);
                    btnDiagnostics.BorderColor = AccentGreen;
                    btnDiagnostics.StatusDotColor = AccentGreen;
                }
                else
                {
                    btnDiagnostics.Text = "Faltan requisitos";
                    btnDiagnostics.ForeColor = AccentAmber;
                    btnDiagnostics.FillColor = Color.FromArgb(48, 34, 14);
                    btnDiagnostics.HoverColor = Color.FromArgb(64, 45, 18);
                    btnDiagnostics.BorderColor = AccentAmber;
                    btnDiagnostics.StatusDotColor = AccentAmber;
                }
            }
            if (btnStartStopServer != null)
            {
                btnStartStopServer.Enabled = isNodeInstalled && isProjectBuilt;
            }
        }

        private string FindExecutable(string name)
        {
            string envPath = Environment.GetEnvironmentVariable("PATH") ?? "";
            string[] dirs = envPath.Split(';');
            foreach (string dir in dirs)
            {
                try
                {
                    string full = Path.Combine(dir.Trim(), name);
                    if (File.Exists(full)) return full;
                }
                catch { }
            }

            if (name == "node.exe")
            {
                string[] defaults = new string[] {
                    @"C:\Program Files\nodejs\node.exe",
                    @"C:\Program Files (x86)\nodejs\node.exe",
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Programs\node\node.exe")
                };
                foreach (string def in defaults)
                {
                    if (File.Exists(def)) return def;
                }
            }

            return null;
        }

        private void FixRequirements(Action onDone)
        {
            ThreadPool.QueueUserWorkItem((state) =>
            {
                try
                {
                    if (!isNodeInstalled)
                    {
                        Log("Instalando Node.js LTS mediante Windows Package Manager (winget)...");
                        Process p = Process.Start(new ProcessStartInfo
                        {
                            FileName = "winget",
                            Arguments = "install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements",
                            UseShellExecute = true
                        });
                        p.WaitForExit();
                        if (p.ExitCode != 0)
                        {
                            Log("Winget falló. Abriendo página oficial de descarga de Node.js...");
                            Process.Start("https://nodejs.org/en/download");
                        }
                    }

                    Log("Instalando dependencias y compilando paquetes de Vinttea...");
                    string cmd = isPnpmInstalled ? "pnpm" : "npx pnpm";
                    Process bp = Process.Start(new ProcessStartInfo
                    {
                        FileName = "cmd.exe",
                        Arguments = string.Format("/c cd /d \"{0}\" && {1} -r run build", appDir, cmd),
                        UseShellExecute = false,
                        CreateNoWindow = true,
                        RedirectStandardOutput = true,
                        RedirectStandardError = true
                    });

                    bp.OutputDataReceived += (s, e) => { if (e.Data != null) Log(e.Data); };
                    bp.ErrorDataReceived += (s, e) => { if (e.Data != null) Log(e.Data); };
                    bp.BeginOutputReadLine();
                    bp.BeginErrorReadLine();
                    bp.WaitForExit();

                    Log("Verificación de requisitos completada.");
                    this.Invoke(new Action(() => {
                        CheckRequirements();
                        if (onDone != null) onDone();
                    }));
                }
                catch (Exception ex)
                {
                    Log("Error configurando requisitos: " + ex.Message);
                    this.Invoke(new Action(() => {
                        if (onDone != null) onDone();
                    }));
                }
            });
        }

        // ==========================================
        // GESTIÓN DE ACCESOS RÁPIDOS A PLATAFORMAS
        // ==========================================
        private void LoadPlatforms()
        {
            string platformsPath = Path.Combine(appDir, "platforms.json");
            if (File.Exists(platformsPath))
            {
                try
                {
                    string json = File.ReadAllText(platformsPath, Encoding.UTF8);
                    JavaScriptSerializer js = new JavaScriptSerializer();
                    activePlatforms = js.Deserialize<List<StreamingPlatform>>(json);
                    if (activePlatforms != null && activePlatforms.Count > 0)
                    {
                        NormalizePlatformColors();
                        return;
                    }
                }
                catch { }
            }

            activePlatforms = new List<StreamingPlatform>
            {
                new StreamingPlatform { Name = "Crunchyroll", Url = "https://www.crunchyroll.com", Icon = "CR", ColorHex = "#ff640a" },
                new StreamingPlatform { Name = "YouTube", Url = "https://www.youtube.com", Icon = "YT", ColorHex = "#ff0000" },
                new StreamingPlatform { Name = "Netflix", Url = "https://www.netflix.com", Icon = "NF", ColorHex = "#e50914" },
                new StreamingPlatform { Name = "Spotify", Url = "https://open.spotify.com", Icon = "SP", ColorHex = "#1db954" }
            };
            SavePlatforms();
        }

        private void NormalizePlatformColors()
        {
            bool changed = false;
            foreach (StreamingPlatform plat in activePlatforms)
            {
                string detected = DetectKnownBrandHex(plat);
                if (!string.IsNullOrEmpty(detected) &&
                    (string.IsNullOrEmpty(plat.ColorHex) || plat.ColorHex.Equals("#818cf8", StringComparison.OrdinalIgnoreCase)))
                {
                    plat.ColorHex = detected;
                    changed = true;
                }
            }
            if (changed) SavePlatforms();
        }

        private string DetectKnownBrandHex(StreamingPlatform plat)
        {
            if (plat == null) return null;
            string key = ((plat.Name ?? "") + " " + (plat.Url ?? "")).ToLowerInvariant();
            if (key.Contains("crunchyroll")) return "#ff640a";
            if (key.Contains("youtube music") || key.Contains("music.youtube")) return "#ff0033";
            if (key.Contains("youtube")) return "#ff0000";
            if (key.Contains("netflix")) return "#e50914";
            if (key.Contains("spotify")) return "#1db954";
            if (key.Contains("amazon") || key.Contains("prime")) return "#00a8e1";
            if (key.Contains("mercado")) return "#ffe600";
            if (key.Contains("twitch")) return "#9146ff";
            if (key.Contains("disney")) return "#1d4ed8";
            if (key.Contains("max") || key.Contains("hbo")) return "#3b5bff";
            if (key.Contains("apple")) return "#d4d4d8";
            if (key.Contains("paramount")) return "#0064ff";
            if (key.Contains("kick")) return "#53fc18";
            if (key.Contains("pluto")) return "#facc15";
            return null;
        }

        private void SavePlatforms()
        {
            try
            {
                string platformsPath = Path.Combine(appDir, "platforms.json");
                JavaScriptSerializer js = new JavaScriptSerializer();
                string json = js.Serialize(activePlatforms);
                File.WriteAllText(platformsPath, json, Encoding.UTF8);
            }
            catch { }
        }

        private void AddPlatform(StreamingPlatform platform)
        {
            if (activePlatforms.Exists(p => p.Url.Equals(platform.Url, StringComparison.OrdinalIgnoreCase) || p.Name.Equals(platform.Name, StringComparison.OrdinalIgnoreCase)))
            {
                MessageBox.Show("Esta plataforma ya está agregada en tus accesos directos.", "Vinttea", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            activePlatforms.Add(platform);
            SavePlatforms();
            RenderPlatformTiles();
            ReflowLayout();
            Log("[Plataformas] Se agregó " + platform.Name + " (" + platform.Url + ").");
        }

        private void RemovePlatform(StreamingPlatform platform)
        {
            activePlatforms.Remove(platform);
            SavePlatforms();
            RenderPlatformTiles();
            ReflowLayout();
            Log("[Plataformas] Se quitó " + platform.Name + ".");
        }

        private void RenderPlatformTiles()
        {
            platformsGridHost.SuspendLayout();
            platformsGridHost.Controls.Clear();

            int total = activePlatforms.Count;
            if (total == 0)
            {
                Label lblEmpty = new Label
                {
                    Text = "Todavía no agregaste plataformas.\r\nUsá el botón “Agregar” arriba a la derecha para crear tu primer acceso.",
                    ForeColor = TextMuted,
                    Font = new Font("Segoe UI", 9f, FontStyle.Italic),
                    AutoSize = false,
                    Size = new Size(InnerWidthPx, 72),
                    Location = new Point(0, 6),
                    TextAlign = ContentAlignment.MiddleCenter
                };
                platformsGridHost.Controls.Add(lblEmpty);
                platformsGridHost.Height = 84;
                platformsCard.Height = 48 + 84 + 14;
                platformsGridHost.ResumeLayout();
                return;
            }

            int tileHeight = 46;
            int gapX = 12;
            int gapY = 10;

            int perRow = (total == 4) ? 2 : 3;
            if (total == 1) perRow = 1;
            if (total == 2) perRow = 2;

            int tileWidth;
            if (perRow == 1) tileWidth = 260;
            else if (perRow == 2) tileWidth = 278; // 278*2 + 12 = 568 exact!
            else tileWidth = 180; // 180*3 + 12*2 = 564

            int rows = (int)Math.Ceiling((double)total / perRow);
            int totalContentHeight = rows * tileHeight + (rows - 1) * gapY;
            int visibleHeight = Math.Min(totalContentHeight, 3 * tileHeight + 2 * gapY);

            int hostWidth = InnerWidthPx;
            int usableWidth = (totalContentHeight > visibleHeight) ? hostWidth - 18 : hostWidth;

            for (int r = 0; r < rows; r++)
            {
                int startIdx = r * perRow;
                int countInRow = Math.Min(perRow, total - startIdx);
                int rowWidth = countInRow * tileWidth + (countInRow - 1) * gapX;
                int startX = Math.Max(0, (usableWidth - rowWidth) / 2);
                int posY = r * (tileHeight + gapY);

                for (int c = 0; c < countInRow; c++)
                {
                    StreamingPlatform plat = activePlatforms[startIdx + c];
                    Color brand = GetPlatformColor(plat);

                    PlatformTile tile = new PlatformTile();
                    tile.Platform = plat;
                    tile.BrandColor = brand;
                    tile.AllowRemoveButton = true;
                    tile.Size = new Size(tileWidth, tileHeight);
                    tile.Location = new Point(startX + c * (tileWidth + gapX), posY);
                    uiToolTip.SetToolTip(tile, "Abrir " + plat.Name + " (" + plat.Url + ") • Clic derecho o × para quitar");

                    tile.Click += (s, e) =>
                    {
                        try
                        {
                            Log("[Plataformas] Abriendo " + plat.Name + "...");
                            Process.Start(plat.Url);
                        }
                        catch (Exception ex)
                        {
                            Log("Error al abrir " + plat.Name + ": " + ex.Message);
                        }
                    };

                    tile.RemoveRequested += (s, e) => RemovePlatform(plat);

                    ContextMenuStrip menu = new ContextMenuStrip();
                    menu.Items.Add("Abrir en navegador", null, (s, e) => { try { Process.Start(plat.Url); } catch { } });
                    menu.Items.Add("-");
                    menu.Items.Add("Quitar acceso directo", null, (s, e) => RemovePlatform(plat));
                    tile.ContextMenuStrip = menu;

                    platformsGridHost.Controls.Add(tile);
                }
            }

            platformsGridHost.Height = visibleHeight + 4;
            platformsCard.Height = 48 + platformsGridHost.Height + 14;
            platformsGridHost.ResumeLayout();
        }

        private Color GetPlatformColor(StreamingPlatform plat)
        {
            string hex = plat != null ? plat.ColorHex : null;
            string detected = DetectKnownBrandHex(plat);
            if (!string.IsNullOrEmpty(detected) &&
                (string.IsNullOrEmpty(hex) || hex.Equals("#818cf8", StringComparison.OrdinalIgnoreCase)))
            {
                hex = detected;
            }
            try
            {
                if (!string.IsNullOrEmpty(hex))
                {
                    return ColorTranslator.FromHtml(hex);
                }
            }
            catch { }
            return AccentIndigo;
        }

        private void ShowAddPlatformDialog()
        {
            Form dlg = new Form();
            dlg.Text = "Agregar Plataforma - Vinttea";
            dlg.ClientSize = new Size(540, 640);
            dlg.StartPosition = FormStartPosition.CenterParent;
            dlg.FormBorderStyle = FormBorderStyle.FixedDialog;
            dlg.MaximizeBox = false;
            dlg.MinimizeBox = false;
            dlg.BackColor = BgDark;
            dlg.ForeColor = TextPrimary;
            dlg.Font = new Font("Segoe UI", 9f);

            Label lblTitle = new Label
            {
                Text = "ELEGÍ UNA PLATAFORMA POPULAR",
                Location = new Point(24, 20),
                Size = new Size(492, 18),
                Font = new Font("Segoe UI", 8.5f, FontStyle.Bold),
                ForeColor = AccentIndigo
            };
            dlg.Controls.Add(lblTitle);

            Panel flowPresets = new Panel
            {
                Location = new Point(24, 46),
                Size = new Size(492, 350),
                AutoScroll = true,
                BackColor = BgDark
            };
            dlg.Controls.Add(flowPresets);

            int pCols = 2;
            int pWidth = 239; // 239*2 + 14 = 492 exact
            int pHeight = 48;
            int pGapX = 14;
            int pGapY = 12;
            for (int i = 0; i < CatalogPlatforms.Length; i++)
            {
                StreamingPlatform plat = CatalogPlatforms[i];
                bool alreadyAdded = activePlatforms.Exists(p =>
                    p.Url.Equals(plat.Url, StringComparison.OrdinalIgnoreCase) ||
                    p.Name.Equals(plat.Name, StringComparison.OrdinalIgnoreCase)
                );

                int row = i / pCols;
                int col = i % pCols;

                PlatformTile tile = new PlatformTile();
                tile.Platform = plat;
                tile.BrandColor = GetPlatformColor(plat);
                tile.IsAlreadyAdded = alreadyAdded;
                tile.Size = new Size(pWidth, pHeight);
                tile.Location = new Point(col * (pWidth + pGapX), row * (pHeight + pGapY));
                tile.Click += (s, e) =>
                {
                    AddPlatform(new StreamingPlatform
                    {
                        Name = plat.Name,
                        Url = plat.Url,
                        Icon = plat.Icon,
                        ColorHex = plat.ColorHex
                    });
                    dlg.Close();
                };
                flowPresets.Controls.Add(tile);
            }

            // Custom URL section with generous breathing room
            dlg.ClientSize = new Size(540, 654);
            RoundedCardPanel customPanel = CreateCardPanel(24, 418, 492, 168);
            dlg.Controls.Add(customPanel);

            Label lblCustomTitle = new Label
            {
                Text = "O AGREGÁ CUALQUIER SITIO WEB",
                Location = new Point(16, 14),
                AutoSize = true,
                Font = new Font("Segoe UI", 8.25f, FontStyle.Bold),
                ForeColor = AccentIndigo
            };
            customPanel.Controls.Add(lblCustomTitle);

            TextBox txtCustomName = new TextBox
            {
                Text = "Nombre (ej. Kick, AnimeFLV)",
                Location = new Point(16, 42),
                Size = new Size(223, 28),
                BackColor = BgDark,
                ForeColor = TextMuted,
                BorderStyle = BorderStyle.FixedSingle,
                Font = new Font("Segoe UI", 9.5f)
            };
            txtCustomName.Enter += (s, e) => { if (txtCustomName.Text == "Nombre (ej. Kick, AnimeFLV)") { txtCustomName.Text = ""; txtCustomName.ForeColor = TextPrimary; } };
            customPanel.Controls.Add(txtCustomName);

            TextBox txtCustomUrl = new TextBox
            {
                Text = "https://...",
                Location = new Point(253, 42),
                Size = new Size(223, 28),
                BackColor = BgDark,
                ForeColor = TextMuted,
                BorderStyle = BorderStyle.FixedSingle,
                Font = new Font("Segoe UI", 9.5f)
            };
            txtCustomUrl.Enter += (s, e) => { if (txtCustomUrl.Text == "https://...") { txtCustomUrl.Text = ""; txtCustomUrl.ForeColor = TextPrimary; } };
            customPanel.Controls.Add(txtCustomUrl);

            Label lblColorPick = new Label
            {
                Text = "Color:",
                Location = new Point(16, 84),
                AutoSize = true,
                ForeColor = TextMuted,
                Font = new Font("Segoe UI", 8.5f, FontStyle.Bold)
            };
            customPanel.Controls.Add(lblColorPick);

            string[] paletteHex = new string[] { "#ff640a", "#ef4444", "#10b981", "#00a8e1", "#8b5cf6", "#ec4899", "#eab308", "#818cf8" };
            string selectedColorHex = paletteHex[7];
            List<Panel> swatches = new List<Panel>();

            for (int c = 0; c < paletteHex.Length; c++)
            {
                string hex = paletteHex[c];
                Color swatchColor = ColorTranslator.FromHtml(hex);
                Panel swatch = new Panel
                {
                    Size = new Size(24, 24),
                    Location = new Point(72 + c * 34, 80),
                    BackColor = CardBg,
                    Cursor = Cursors.Hand,
                    Tag = hex
                };
                swatch.Paint += (s, e) =>
                {
                    e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
                    bool selected = ((string)swatch.Tag) == selectedColorHex;
                    Color fill = ColorTranslator.FromHtml((string)swatch.Tag);
                    using (Brush b = new SolidBrush(fill))
                    {
                        e.Graphics.FillEllipse(b, 2, 2, 19, 19);
                    }
                    if (selected)
                    {
                        using (Pen p = new Pen(Color.White, 2f))
                        {
                            e.Graphics.DrawEllipse(p, 1, 1, 21, 21);
                        }
                    }
                };
                swatch.Click += (s, e) =>
                {
                    selectedColorHex = (string)swatch.Tag;
                    foreach (Panel sw in swatches) sw.Invalidate();
                };
                swatches.Add(swatch);
                customPanel.Controls.Add(swatch);
            }

            ModernButton btnAddCustom = CreateModernButton("Agregar sitio personalizado", 16, 118, 460, 36, AccentIndigoBg, Color.White, VectorIconKind.Plus);
            btnAddCustom.BorderColor = AccentIndigo;
            btnAddCustom.Click += (s, e) =>
            {
                string name = txtCustomName.Text.Trim();
                string url = txtCustomUrl.Text.Trim();
                if (string.IsNullOrEmpty(name) || name == "Nombre (ej. Kick, AnimeFLV)" || string.IsNullOrEmpty(url) || url == "https://...")
                {
                    MessageBox.Show("Por favor ingresá un nombre y una URL válida.", "Vinttea", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                    return;
                }
                if (!url.StartsWith("http://") && !url.StartsWith("https://"))
                {
                    url = "https://" + url;
                }
                AddPlatform(new StreamingPlatform { Name = name, Url = url, Icon = name.Substring(0, 1).ToUpperInvariant(), ColorHex = selectedColorHex });
                dlg.Close();
            };
            customPanel.Controls.Add(btnAddCustom);

            ModernButton btnClose = CreateModernButton("Cerrar", 200, 602, 140, 34, ButtonDark, TextPrimary, VectorIconKind.None);
            btnClose.Click += (s, e) => dlg.Close();
            dlg.Controls.Add(btnClose);

            dlg.ShowDialog(this);
        }

        private void ShowDiagnosticDialog()
        {
            CheckRequirements();

            Form dlg = new Form();
            dlg.Text = "Estado del Sistema - Vinttea";
            dlg.ClientSize = new Size(510, 458);
            dlg.StartPosition = FormStartPosition.CenterParent;
            dlg.FormBorderStyle = FormBorderStyle.FixedDialog;
            dlg.MaximizeBox = false;
            dlg.MinimizeBox = false;
            dlg.BackColor = BgDark;
            dlg.ForeColor = TextPrimary;
            dlg.Font = new Font("Segoe UI", 9.25f);

            bool ready = isNodeInstalled && isProjectBuilt;

            // Summary banner card
            RoundedCardPanel bannerCard = CreateCardPanel(20, 16, 470, 68);
            bannerCard.FillColor = ready ? Color.FromArgb(14, 36, 30) : Color.FromArgb(46, 31, 14);
            bannerCard.BorderColor = ready ? AccentGreen : AccentAmber;
            bannerCard.HighlightColor = Color.Empty;
            dlg.Controls.Add(bannerCard);

            Label lblOverall = new Label
            {
                Text = ready ? "Todo listo para usar Vinttea" : "Falta configurar requisitos para iniciar",
                Location = new Point(16, 12),
                Size = new Size(438, 22),
                ForeColor = ready ? AccentGreen : AccentAmber,
                Font = new Font("Segoe UI", 10.5f, FontStyle.Bold)
            };
            bannerCard.Controls.Add(lblOverall);

            Label lblExplanation = new Label
            {
                Text = ready
                    ? "Tu PC tiene todo lo necesario para encender el servidor y conectar el celular."
                    : "Usá el botón 'Instalar o reparar' de abajo para solucionarlo automáticamente.",
                Location = new Point(16, 36),
                Size = new Size(438, 20),
                ForeColor = TextPrimary,
                Font = new Font("Segoe UI", 8.5f)
            };
            bannerCard.Controls.Add(lblExplanation);

            // Checklist container
            RoundedCardPanel listCard = CreateCardPanel(20, 96, 470, 246);
            dlg.Controls.Add(listCard);

            Label lblSection = new Label
            {
                Text = "VERIFICACIÓN DE COMPONENTES",
                Location = new Point(16, 12),
                AutoSize = true,
                Font = new Font("Segoe UI", 8f, FontStyle.Bold),
                ForeColor = AccentIndigo
            };
            listCard.Controls.Add(lblSection);

            Label nodeBadge, buildBadge, extBadge, pnpmBadge;
            AddCheckRow(
                listCard, 38,
                "Motor Node.js (Obligatorio)",
                "Necesario para ejecutar el servidor local en tu PC.",
                isNodeInstalled ? "LISTO" : "FALTA",
                isNodeInstalled ? AccentGreen : AccentRed,
                out nodeBadge
            );
            AddCheckRow(
                listCard, 88,
                "Servidor de Vinttea (Obligatorio)",
                "Archivos compilados del panel web y WebSocket.",
                isProjectBuilt ? "LISTO" : "SIN COMPILAR",
                isProjectBuilt ? AccentGreen : AccentRed,
                out buildBadge
            );
            AddCheckRow(
                listCard, 138,
                "Extensión de Navegador",
                "Conecta Chrome o Edge con el control remoto del celular.",
                isExtensionBuilt ? "DISPONIBLE" : "PENDIENTE",
                isExtensionBuilt ? AccentGreen : AccentAmber,
                out extBadge
            );
            AddCheckRow(
                listCard, 188,
                "Gestor pnpm (Solo si compilás)",
                "Opcional. Si no está instalado se usa npx automáticamente.",
                isPnpmInstalled ? "INSTALADO" : "OPCIONAL",
                isPnpmInstalled ? AccentGreen : AccentIndigo,
                out pnpmBadge
            );

            // Action Buttons
            ModernButton btnFix = CreateModernButton(
                ready ? "Recompilar / Reparar archivos" : "Instalar o reparar requisitos",
                20, 356, 230, 38,
                ready ? ButtonDark : AccentIndigoBg,
                Color.White,
                VectorIconKind.Wrench
            );
            btnFix.BorderColor = ready ? ButtonDarkBorder : AccentIndigo;
            btnFix.Font = new Font("Segoe UI", 9f, FontStyle.Bold);
            btnFix.Click += (s, e) =>
            {
                btnFix.Enabled = false;
                btnFix.Text = "Configurando...";
                FixRequirements(() =>
                {
                    if (dlg.IsHandleCreated && !dlg.IsDisposed)
                    {
                        dlg.Invoke(new Action(() =>
                        {
                            bool nowReady = isNodeInstalled && isProjectBuilt;
                            bannerCard.FillColor = nowReady ? Color.FromArgb(14, 36, 30) : Color.FromArgb(46, 31, 14);
                            bannerCard.BorderColor = nowReady ? AccentGreen : AccentAmber;
                            bannerCard.Invalidate();
                            lblOverall.Text = nowReady ? "Todo listo para usar Vinttea" : "Falta configurar requisitos para iniciar";
                            lblOverall.ForeColor = nowReady ? AccentGreen : AccentAmber;

                            UpdateBadgeLabel(nodeBadge, isNodeInstalled ? "LISTO" : "FALTA", isNodeInstalled ? AccentGreen : AccentRed);
                            UpdateBadgeLabel(buildBadge, isProjectBuilt ? "LISTO" : "SIN COMPILAR", isProjectBuilt ? AccentGreen : AccentRed);
                            UpdateBadgeLabel(extBadge, isExtensionBuilt ? "DISPONIBLE" : "PENDIENTE", isExtensionBuilt ? AccentGreen : AccentAmber);
                            UpdateBadgeLabel(pnpmBadge, isPnpmInstalled ? "INSTALADO" : "OPCIONAL", isPnpmInstalled ? AccentGreen : AccentIndigo);

                            btnFix.Enabled = true;
                            btnFix.Text = nowReady ? "Recompilar / Reparar archivos" : "Instalar o reparar requisitos";
                        }));
                    }
                });
            };
            dlg.Controls.Add(btnFix);

            ModernButton btnShortcut = CreateModernButton("Acceso directo en Escritorio", 260, 356, 230, 38, ButtonDark, TextPrimary, VectorIconKind.Shortcut);
            btnShortcut.IconColor = AccentIndigo;
            btnShortcut.Click += (s, e) => CreateDesktopShortcut();
            dlg.Controls.Add(btnShortcut);

            ModernButton btnClose = CreateModernButton("Cerrar", 195, 408, 120, 34, ButtonDark, TextPrimary, VectorIconKind.None);
            btnClose.Click += (s, e) => dlg.Close();
            dlg.Controls.Add(btnClose);

            dlg.ShowDialog(this);
        }

        private void AddCheckRow(Control parent, int y, string title, string description, string badgeText, Color badgeColor, out Label badgeLabel)
        {
            RoundedCardPanel row = new RoundedCardPanel();
            row.Location = new Point(14, y);
            row.Size = new Size(442, 44);
            row.CornerRadius = 9;
            row.FillColor = SurfaceSubtle;
            row.BorderColor = Color.FromArgb(30, 36, 56);
            row.HighlightColor = Color.Empty;
            parent.Controls.Add(row);

            Label lblTitle = new Label
            {
                Text = title,
                Location = new Point(12, 5),
                Size = new Size(315, 17),
                Font = new Font("Segoe UI", 8.75f, FontStyle.Bold),
                ForeColor = TextPrimary
            };
            row.Controls.Add(lblTitle);

            Label lblDesc = new Label
            {
                Text = description,
                Location = new Point(12, 23),
                Size = new Size(315, 15),
                Font = new Font("Segoe UI", 7.75f, FontStyle.Regular),
                ForeColor = TextMuted
            };
            row.Controls.Add(lblDesc);

            badgeLabel = new Label
            {
                Location = new Point(332, 11),
                Size = new Size(98, 22),
                TextAlign = ContentAlignment.MiddleCenter,
                Font = new Font("Segoe UI", 7.5f, FontStyle.Bold)
            };
            UpdateBadgeLabel(badgeLabel, badgeText, badgeColor);
            row.Controls.Add(badgeLabel);
        }

        private void UpdateBadgeLabel(Label badge, string text, Color color)
        {
            badge.Text = text;
            badge.ForeColor = color;
            badge.BackColor = UiGraphics.Blend(SurfaceSubtle, color, 0.22);
        }

        private void CreateDesktopShortcut()
        {
            try
            {
                string desktopPath = Environment.GetFolderPath(Environment.SpecialFolder.Desktop);
                string shortcutPath = Path.Combine(desktopPath, "Vinttea.lnk");
                string targetExe = Path.Combine(appDir, "Vinttea.exe");
                string iconPath = Path.Combine(appDir, "Vinttea.ico");

                Type shellType = Type.GetTypeFromProgID("WScript.Shell");
                dynamic shell = Activator.CreateInstance(shellType);
                dynamic shortcut = shell.CreateShortcut(shortcutPath);

                shortcut.TargetPath = targetExe;
                shortcut.WorkingDirectory = appDir;
                shortcut.Description = "Vinttea - Control remoto para PC";
                if (File.Exists(iconPath))
                {
                    shortcut.IconLocation = iconPath + ",0";
                }
                shortcut.Save();

                Log("Acceso directo creado en el Escritorio: " + shortcutPath);
                MessageBox.Show("¡Acceso directo de Vinttea creado en tu Escritorio!", "Vinttea", MessageBoxButtons.OK, MessageBoxIcon.Information);
            }
            catch (Exception ex)
            {
                Log("Error al crear acceso directo: " + ex.Message);
                MessageBox.Show("No se pudo crear el acceso directo: " + ex.Message, "Vinttea", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
        }

        // ==========================================
        // 2. GESTIÓN DEL SERVIDOR FASTIFY + WS
        // ==========================================
        private bool isServerRunning = false;
        private string activeLocalIp = "localhost";
        private bool alertedPcLow = false;
        private bool alertedPcCritical = false;
        private bool alertedPcFull = false;

        private void ToggleServer()
        {
            if (isServerRunning)
            {
                StopServer();
            }
            else
            {
                StartServer();
            }
        }

        private void StartServer()
        {
            if (isServerRunning) return;

            string nodePath = FindExecutable("node.exe") ?? "node";
            string serverDist = Path.Combine(appDir, @"packages\server\dist\index.cjs");
            if (!File.Exists(serverDist))
            {
                serverDist = Path.Combine(appDir, @"packages\server\dist\index.js");
            }

            if (!File.Exists(serverDist))
            {
                MessageBox.Show("El servidor no está compilado aún. Abrí 'Estado del Sistema' arriba y hacé clic en 'Instalar o reparar requisitos'.", "Vinttea", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }

            try
            {
                serverProcess = new Process();
                serverProcess.StartInfo = new ProcessStartInfo
                {
                    FileName = nodePath,
                    Arguments = string.Format("\"{0}\"", serverDist),
                    WorkingDirectory = appDir,
                    CreateNoWindow = true,
                    UseShellExecute = false,
                    RedirectStandardOutput = true,
                    RedirectStandardError = true
                };

                serverProcess.OutputDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) Log("[Servidor] " + e.Data); };
                serverProcess.ErrorDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) Log("[Servidor ERR] " + e.Data); };

                serverProcess.Start();
                serverProcess.BeginOutputReadLine();
                serverProcess.BeginErrorReadLine();

                isServerRunning = true;
                UpdateServerUI(true);
                Log("Iniciando servidor Vinttea...");
            }
            catch (Exception ex)
            {
                Log("Error al iniciar servidor: " + ex.Message);
                MessageBox.Show("Error al iniciar el servidor: " + ex.Message, "Vinttea", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void StopServer()
        {
            if (serverProcess != null && !serverProcess.HasExited)
            {
                try
                {
                    serverProcess.Kill();
                    serverProcess.Dispose();
                }
                catch { }
            }
            serverProcess = null;
            isServerRunning = false;
            UpdateServerUI(false);
            Log("Servidor detenido.");
        }

        private void UpdateServerUI(bool running)
        {
            if (serverStatusPill.InvokeRequired)
            {
                this.Invoke(new Action<bool>(UpdateServerUI), running);
                return;
            }

            if (running)
            {
                serverStatusPill.Text = "SERVIDOR ACTIVO  •  PUERTO 9876";
                serverStatusPill.ForeColor = AccentGreen;
                serverStatusPill.StatusDotColor = AccentGreen;
                serverStatusPill.FillColor = Color.FromArgb(14, 38, 32);
                serverStatusPill.HoverColor = serverStatusPill.FillColor;
                serverStatusPill.BorderColor = AccentGreen;
                serverStatusPill.Invalidate();

                btnStartStopServer.Text = "DETENER SERVIDOR";
                btnStartStopServer.IconKind = VectorIconKind.Stop;
                btnStartStopServer.FillColor = AccentRed;
                btnStartStopServer.HoverColor = Color.FromArgb(248, 86, 86);
                btnStartStopServer.BorderColor = Color.FromArgb(252, 129, 129);
                lblClientsValue.Text = "Conectando...";
                lblClientsValue.ForeColor = TextMuted;
            }
            else
            {
                serverStatusPill.Text = "SERVIDOR DETENIDO";
                serverStatusPill.ForeColor = AccentRed;
                serverStatusPill.StatusDotColor = AccentRed;
                serverStatusPill.FillColor = Color.FromArgb(44, 20, 26);
                serverStatusPill.HoverColor = serverStatusPill.FillColor;
                serverStatusPill.BorderColor = AccentRed;
                serverStatusPill.Invalidate();

                btnStartStopServer.Text = "INICIAR SERVIDOR";
                btnStartStopServer.IconKind = VectorIconKind.Play;
                btnStartStopServer.FillColor = AccentGreen;
                btnStartStopServer.HoverColor = Color.FromArgb(20, 205, 145);
                btnStartStopServer.BorderColor = Color.FromArgb(52, 211, 153);
                lblClientsValue.Text = "Servidor detenido";
                lblClientsValue.ForeColor = TextMuted;
            }
        }

        private void PollServerStatus()
        {
            if (!isServerRunning) return;

            ThreadPool.QueueUserWorkItem((st) =>
            {
                try
                {
                    HttpWebRequest req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:9876/api/status");
                    req.Timeout = 1500;
                    using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                    using (StreamReader rdr = new StreamReader(resp.GetResponseStream()))
                    {
                        string json = rdr.ReadToEnd();

                        bool extConnected = json.Contains("\"extensionConnected\":true");
                        Match remotesMatch = Regex.Match(json, "\"activeRemotes\":(\\d+)");
                        Match ipMatch = Regex.Match(json, "\"localIp\":\"([^\"]+)\"");

                        string remotes = remotesMatch.Success ? remotesMatch.Groups[1].Value : "0";
                        if (ipMatch.Success) activeLocalIp = ipMatch.Groups[1].Value;

                        bool alertsEnabled = !json.Contains("\"batteryAlerts\":{") || Regex.IsMatch(json, "\"batteryAlerts\":\\{[^}]*\"enabled\":true");
                        bool alertLowEnabled = !json.Contains("\"batteryAlerts\":{") || Regex.IsMatch(json, "\"batteryAlerts\":\\{[^}]*\"alertLow\":true");
                        bool alertFullEnabled = !json.Contains("\"batteryAlerts\":{") || Regex.IsMatch(json, "\"batteryAlerts\":\\{[^}]*\"alertFull\":true");

                        this.Invoke(new Action(() =>
                        {
                            lblLocalUrlValue.Text = "http://localhost:9876";
                            lblNetworkUrlValue.Text = string.Format("http://{0}:9876", activeLocalIp);
                            lblClientsValue.Text = string.Format("{0} rem. • Ext: {1}", remotes, extConnected ? "Activa" : "Esperando");
                            lblClientsValue.ForeColor = extConnected ? AccentGreen : TextPrimary;
                            CheckPcBatteryNotification(alertsEnabled, alertLowEnabled, alertFullEnabled);
                        }));
                    }
                }
                catch
                {
                    // Server might still be launching
                }
            });
        }

        private void CheckPcBatteryNotification(bool alertsEnabled, bool alertLow, bool alertFull)
        {
            if (!alertsEnabled || trayIcon == null) return;

            try
            {
                PowerStatus ps = SystemInformation.PowerStatus;
                if ((ps.BatteryChargeStatus & BatteryChargeStatus.NoSystemBattery) != 0) return;

                int percent = (int)Math.Round(ps.BatteryLifePercent * 100.0f);
                if (percent < 0 || percent > 100) return;
                bool charging = ps.PowerLineStatus == PowerLineStatus.Online;

                if (charging || percent > 25) alertedPcLow = false;
                if (charging || percent > 15) alertedPcCritical = false;
                if (!charging || percent < 95) alertedPcFull = false;

                if (alertFull && charging && percent >= 100 && !alertedPcFull)
                {
                    alertedPcFull = true;
                    trayIcon.ShowBalloonTip(
                        6000,
                        "Vinttea • Batería al 100%",
                        "La batería de tu PC está completamente cargada. Ya podés desconectar el cargador.",
                        ToolTipIcon.Info
                    );
                    Log("[Batería] Notebook cargada al 100%.");
                }
                else if (alertLow && !charging && percent <= 10 && !alertedPcCritical)
                {
                    alertedPcCritical = true;
                    alertedPcLow = true;
                    trayIcon.ShowBalloonTip(
                        7000,
                        string.Format("Vinttea • Batería crítica ({0}%)", percent),
                        "Tu PC tiene muy poca batería. Conectá el cargador para que no se apague.",
                        ToolTipIcon.Error
                    );
                    Log(string.Format("[Batería] Alerta crítica: {0}% restante.", percent));
                }
                else if (alertLow && !charging && percent <= 20 && !alertedPcLow)
                {
                    alertedPcLow = true;
                    trayIcon.ShowBalloonTip(
                        6000,
                        string.Format("Vinttea • Batería baja ({0}%)", percent),
                        "Tu PC se está quedando sin batería. Conectá el cargador pronto.",
                        ToolTipIcon.Warning
                    );
                    Log(string.Format("[Batería] Alerta baja: {0}% restante.", percent));
                }
            }
            catch { }
        }

        private void OpenWebRemote()
        {
            if (!isServerRunning) StartServer();
            Process.Start("http://localhost:9876");
        }

        private void ShowQrDialog()
        {
            if (!isServerRunning) StartServer();

            string networkUrl = string.Format("http://{0}:9876", activeLocalIp);

            Form qrForm = new Form();
            qrForm.Text = "Conectar Celular - Vinttea";
            qrForm.ClientSize = new Size(400, 468);
            qrForm.StartPosition = FormStartPosition.CenterParent;
            qrForm.FormBorderStyle = FormBorderStyle.FixedDialog;
            qrForm.MaximizeBox = false;
            qrForm.MinimizeBox = false;
            qrForm.BackColor = BgDark;
            qrForm.ForeColor = TextPrimary;
            qrForm.Font = new Font("Segoe UI", 9.25f);

            Label title = new Label();
            title.Text = "Escaneá este código con tu celular";
            title.Font = new Font("Segoe UI", 12f, FontStyle.Bold);
            title.TextAlign = ContentAlignment.MiddleCenter;
            title.Location = new Point(20, 16);
            title.Size = new Size(360, 28);
            qrForm.Controls.Add(title);

            Label subtitle = new Label();
            subtitle.Text = "Asegurate de que tu celular y tu PC estén en el mismo WiFi.";
            subtitle.Font = new Font("Segoe UI", 8.5f);
            subtitle.ForeColor = TextMuted;
            subtitle.TextAlign = ContentAlignment.MiddleCenter;
            subtitle.Location = new Point(20, 44);
            subtitle.Size = new Size(360, 20);
            qrForm.Controls.Add(subtitle);

            RoundedCardPanel qrCard = CreateCardPanel(70, 74, 260, 260);
            qrCard.FillColor = Color.White;
            qrCard.BorderColor = AccentIndigo;
            qrCard.HighlightColor = Color.Empty;
            qrForm.Controls.Add(qrCard);

            PictureBox pic = new PictureBox();
            pic.Size = new Size(236, 236);
            pic.Location = new Point(12, 12);
            pic.SizeMode = PictureBoxSizeMode.Zoom;
            pic.BackColor = Color.White;
            qrCard.Controls.Add(pic);

            string qrApiUrl = string.Format("https://api.qrserver.com/v1/create-qr-code/?size=240x240&data={0}", Uri.EscapeDataString(networkUrl));
            ThreadPool.QueueUserWorkItem((st) =>
            {
                try
                {
                    using (WebClient wc = new WebClient())
                    {
                        byte[] bytes = wc.DownloadData(qrApiUrl);
                        using (MemoryStream ms = new MemoryStream(bytes))
                        {
                            Image img = Image.FromStream(ms);
                            if (pic.IsHandleCreated && !pic.IsDisposed)
                            {
                                pic.Invoke(new Action(() => pic.Image = (Image)img.Clone()));
                            }
                        }
                    }
                }
                catch { }
            });

            Label urlLabel = new Label();
            urlLabel.Text = networkUrl;
            urlLabel.Font = new Font("Segoe UI", 10.5f, FontStyle.Bold);
            urlLabel.ForeColor = AccentIndigo;
            urlLabel.TextAlign = ContentAlignment.MiddleCenter;
            urlLabel.Location = new Point(20, 346);
            urlLabel.Size = new Size(360, 26);
            qrForm.Controls.Add(urlLabel);

            ModernButton btnCopy = CreateModernButton("Copiar enlace WiFi", 100, 384, 200, 38, AccentIndigoBg, Color.White, VectorIconKind.Copy);
            btnCopy.BorderColor = AccentIndigo;
            btnCopy.Click += (s, e) =>
            {
                Clipboard.SetText(networkUrl);
                btnCopy.Text = "¡Enlace copiado!";
                btnCopy.FillColor = AccentGreen;
                btnCopy.BorderColor = AccentGreen;
            };
            qrForm.Controls.Add(btnCopy);

            ModernButton btnClose = CreateModernButton("Cerrar", 145, 428, 110, 28, ButtonDark, TextMuted, VectorIconKind.None);
            btnClose.Font = new Font("Segoe UI", 8.5f, FontStyle.Bold);
            btnClose.Click += (s, e) => qrForm.Close();
            qrForm.Controls.Add(btnClose);

            qrForm.ShowDialog(this);
        }

        private void OpenExtensionSetup()
        {
            string extDir = Path.Combine(appDir, @"packages\extension\.output\chrome-mv3");
            if (!Directory.Exists(extDir))
            {
                extDir = Path.Combine(appDir, @"packages\extension");
            }

            Process.Start("explorer.exe", extDir);

            MessageBox.Show(
                "Para instalar la extensión en Google Chrome o Microsoft Edge:\n\n" +
                "1. Abrí en tu navegador: chrome://extensions o edge://extensions\n" +
                "2. Activá la casilla 'Modo de desarrollador' arriba a la derecha.\n" +
                "3. Hacé clic en 'Cargar descomprimida' (Load unpacked).\n" +
                "4. Seleccioná la carpeta que se acaba de abrir en el explorador:\n" +
                extDir,
                "Cómo instalar la Extensión Vinttea",
                MessageBoxButtons.OK,
                MessageBoxIcon.Information
            );
        }

        // ==========================================
        // 3. ACTUALIZACIONES DESDE GITHUB RELEASES
        // ==========================================
        private void SetUpdatePanelExpanded(bool expanded)
        {
            if (InvokeRequired)
            {
                Invoke(new Action<bool>(SetUpdatePanelExpanded), expanded);
                return;
            }

            isUpdatePanelExpanded = expanded;
            if (!expanded)
            {
                lblUpdateProgress.Visible = false;
                updateProgressBar.Visible = false;
                updateProgressBar.Style = ProgressBarStyle.Continuous;
                updateProgressBar.Value = 0;
            }
            ReflowLayout();
        }

        private void CheckForUpdates(bool isManual)
        {
            btnCheckUpdates.Enabled = false;
            btnCheckUpdates.Text = "Buscando...";
            SetUpdatePanelExpanded(true);
            ReportUpdateProgress("Buscando actualizaciones...", -1);
            Log("Consultando releases en GitHub: " + GitHubRepo + "...");

            ThreadPool.QueueUserWorkItem((st) =>
            {
                try
                {
                    string apiUrl = string.Format("https://api.github.com/repos/{0}/releases/latest", GitHubRepo);
                    HttpWebRequest req = (HttpWebRequest)WebRequest.Create(apiUrl);
                    req.UserAgent = "Vinttea-Launcher";
                    req.Timeout = 8000;

                    using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                    using (StreamReader rdr = new StreamReader(resp.GetResponseStream()))
                    {
                        string json = rdr.ReadToEnd();

                        Match tagMatch = Regex.Match(json, "\"tag_name\":\"([^\"]+)\"");
                        Match nameMatch = Regex.Match(json, "\"name\":\"([^\"]+)\"");
                        Match bodyMatch = Regex.Match(json, "\"body\":\"([^\"]+)\"");

                        if (!tagMatch.Success)
                        {
                            this.Invoke(new Action(() => {
                                Log("No se encontraron releases publicadas aún en GitHub.");
                                if (isManual) MessageBox.Show("No se encontraron versiones publicadas en GitHub.", "Vinttea", MessageBoxButtons.OK, MessageBoxIcon.Information);
                                ResetUpdateBtn();
                                SetUpdatePanelExpanded(false);
                            }));
                            return;
                        }

                        string remoteTag = tagMatch.Groups[1].Value.TrimStart('v', 'V');
                        string releaseTag = tagMatch.Groups[1].Value;
                        string expectedZipName = "Vinttea-" + releaseTag + "-Windows.zip";
                        Match zipMatch = Regex.Match(
                            json,
                            "\"name\":\"" + Regex.Escape(expectedZipName) + "\"[\\s\\S]*?\"browser_download_url\":\"([^\"]+\\.zip)\""
                        );
                        string releaseName = nameMatch.Success ? nameMatch.Groups[1].Value : remoteTag;
                        string releaseBody = bodyMatch.Success ? Regex.Unescape(bodyMatch.Groups[1].Value) : "Mejoras y correcciones.";
                        string downloadUrl = zipMatch.Success ? zipMatch.Groups[1].Value : null;

                        Version currentVer = new Version(displayedVersion);
                        Version remoteVer = new Version(remoteTag);

                        if (remoteVer > currentVer)
                        {
                            this.Invoke(new Action(() =>
                            {
                                Log("¡Nueva versión disponible en GitHub: v" + remoteTag + "!");
                                DialogResult dr = MessageBox.Show(
                                    string.Format("¡Nueva actualización disponible: v{0}!\n\n{1}\n\n¿Deseas descargar e instalar la actualización ahora?", remoteTag, releaseBody),
                                    "Actualización de Vinttea",
                                    MessageBoxButtons.YesNo,
                                    MessageBoxIcon.Information
                                );

                                if (dr == DialogResult.Yes && !string.IsNullOrEmpty(downloadUrl))
                                {
                                    InstallUpdate(downloadUrl, remoteTag);
                                }
                                else
                                {
                                    if (dr == DialogResult.Yes)
                                    {
                                        MessageBox.Show("La release no tiene un archivo de actualización descargable.", "Actualización de Vinttea", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                                    }
                                    ResetUpdateBtn();
                                    SetUpdatePanelExpanded(false);
                                }
                            }));
                        }
                        else
                        {
                            this.Invoke(new Action(() =>
                            {
                                Log("Vinttea ya está actualizado en la versión más reciente (v" + displayedVersion + ").");
                                if (isManual) MessageBox.Show("Vinttea ya está en la versión más reciente (v" + displayedVersion + ").", "Vinttea", MessageBoxButtons.OK, MessageBoxIcon.Information);
                                ResetUpdateBtn();
                                SetUpdatePanelExpanded(false);
                            }));
                        }
                    }
                }
                catch (Exception ex)
                {
                    this.Invoke(new Action(() =>
                    {
                        Log("No se pudo verificar actualizaciones: " + ex.Message);
                        if (isManual) MessageBox.Show("No se pudo conectar con GitHub: " + ex.Message, "Vinttea", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                        ResetUpdateBtn();
                        SetUpdatePanelExpanded(false);
                    }));
                }
            });
        }

        private void ResetUpdateBtn()
        {
            if (btnCheckUpdates.InvokeRequired)
            {
                btnCheckUpdates.Invoke(new Action(ResetUpdateBtn));
                return;
            }
            btnCheckUpdates.Enabled = true;
            btnCheckUpdates.Text = "Buscar Actualizaciones";
        }

        private void ReportUpdateProgress(string message, int percent)
        {
            if (IsDisposed || !IsHandleCreated) return;
            if (InvokeRequired)
            {
                BeginInvoke(new Action<string, int>(ReportUpdateProgress), message, percent);
                return;
            }

            lblUpdateProgress.Text = message;
            lblUpdateProgress.Visible = true;
            updateProgressBar.Visible = true;
            if (percent < 0)
            {
                updateProgressBar.Style = ProgressBarStyle.Marquee;
            }
            else
            {
                updateProgressBar.Style = ProgressBarStyle.Continuous;
                updateProgressBar.Value = Math.Max(0, Math.Min(100, percent));
            }
        }

        private void SetDisplayedVersion(string version)
        {
            if (InvokeRequired)
            {
                Invoke(new Action<string>(SetDisplayedVersion), version);
                return;
            }

            displayedVersion = version;
            lblUpdateStatus.Text = string.Format("Versión v{0}  •  {1}", displayedVersion, GitHubRepo);
            headerPanel.Invalidate();
        }

        private bool AskRestartNow(string version)
        {
            using (Form prompt = new Form())
            using (Label message = new Label())
            using (ModernButton restartButton = CreateModernButton("Sí, reiniciar", 154, 100, 120, 36, AccentGreen, Color.White, VectorIconKind.Refresh))
            using (ModernButton laterButton = CreateModernButton("Después", 284, 100, 110, 36, ButtonDark, TextPrimary, VectorIconKind.None))
            {
                prompt.Text = "Actualización lista";
                prompt.ClientSize = new Size(420, 160);
                prompt.FormBorderStyle = FormBorderStyle.FixedDialog;
                prompt.StartPosition = FormStartPosition.CenterParent;
                prompt.MaximizeBox = false;
                prompt.MinimizeBox = false;
                prompt.BackColor = BgDark;
                prompt.ForeColor = TextPrimary;
                prompt.Font = new Font("Segoe UI", 9.25f, FontStyle.Regular);

                message.Text = string.Format(
                    "Vinttea se actualizó a la versión v{0}.\n¿Querés reiniciar ahora para ver los cambios?",
                    version
                );
                message.Location = new Point(22, 22);
                message.Size = new Size(376, 56);
                message.ForeColor = TextPrimary;

                restartButton.BorderColor = Color.FromArgb(52, 211, 153);
                restartButton.Click += (s, e) => { prompt.DialogResult = DialogResult.Yes; prompt.Close(); };
                laterButton.Click += (s, e) => { prompt.DialogResult = DialogResult.No; prompt.Close(); };

                prompt.Controls.Add(message);
                prompt.Controls.Add(restartButton);
                prompt.Controls.Add(laterButton);
                return prompt.ShowDialog(this) == DialogResult.Yes;
            }
        }

        private void InstallUpdate(string downloadUrl, string newVersion)
        {
            updateInProgress = true;
            SetUpdatePanelExpanded(true);
            btnCheckUpdates.Enabled = false;
            btnCheckUpdates.Text = "Actualizando...";
            ReportUpdateProgress("Preparando la descarga...", 0);
            Log("Descargando actualización v" + newVersion + "...");
            ThreadPool.QueueUserWorkItem((st) =>
            {
                try
                {
                    string tempZip = Path.Combine(Path.GetTempPath(), "vinttea-update-" + newVersion + ".zip");
                    string extractDir = Path.Combine(Path.GetTempPath(), "vinttea-update-extracted-" + newVersion);

                    DownloadUpdateWithProgress(downloadUrl, tempZip);

                    ReportUpdateProgress("Extrayendo la actualización...", -1);
                    Log("Extrayendo archivos de la actualización...");
                    if (Directory.Exists(extractDir)) Directory.Delete(extractDir, true);
                    ZipFile.ExtractToDirectory(tempZip, extractDir);

                    string sourceDir = extractDir;
                    string[] subDirs = Directory.GetDirectories(extractDir);
                    if (subDirs.Length == 1 && !Directory.Exists(Path.Combine(extractDir, "packages")))
                    {
                        sourceDir = subDirs[0];
                    }

                    UpdatePackageVersions(sourceDir, newVersion);

                    StopServer();

                    ReportUpdateProgress("Instalando archivos...", -1);
                    Log("Reemplazando y agregando archivos actualizados...");
                    CopyDirectory(sourceDir, appDir);

                    Log("¡Actualización completada exitosamente a v" + newVersion + "!");
                    ReportUpdateProgress("Actualización completada.", 100);
                    SetDisplayedVersion(newVersion);
                    bool restartNow = (bool)Invoke(new Func<bool>(() => AskRestartNow(newVersion)));
                    if (restartNow)
                    {
                        updateInProgress = false;
                        Invoke(new Action(() => Application.Restart()));
                        return;
                    }

                    Log("Reinicio pospuesto; los cambios se aplicarán al volver a abrir Vinttea.");
                    ReportUpdateProgress("Listo. Reiniciá Vinttea cuando quieras aplicar los cambios.", 100);
                    updateInProgress = false;
                    Invoke(new Action(ResetUpdateBtn));
                    Invoke(new Action(() => SetUpdatePanelExpanded(false)));
                }
                catch (Exception ex)
                {
                    Log("Error durante la actualización: " + ex.Message);
                    updateInProgress = false;
                    if (!IsDisposed && IsHandleCreated)
                    {
                        Invoke(new Action(() =>
                        {
                            updateProgressBar.Visible = false;
                            lblUpdateProgress.Visible = false;
                            ResetUpdateBtn();
                            SetUpdatePanelExpanded(false);
                            MessageBox.Show("Hubo un error al aplicar la actualización: " + ex.Message, "Vinttea", MessageBoxButtons.OK, MessageBoxIcon.Error);
                        }));
                    }
                }
            });
        }

        private void DownloadUpdateWithProgress(string downloadUrl, string destinationPath)
        {
            HttpWebRequest request = (HttpWebRequest)WebRequest.Create(downloadUrl);
            request.UserAgent = "Vinttea-Launcher";
            request.Timeout = 30000;

            using (HttpWebResponse response = (HttpWebResponse)request.GetResponse())
            using (Stream input = response.GetResponseStream())
            using (FileStream output = new FileStream(destinationPath, FileMode.Create, FileAccess.Write, FileShare.None))
            {
                long totalBytes = response.ContentLength;
                long downloadedBytes = 0;
                byte[] buffer = new byte[64 * 1024];
                int bytesRead;

                while ((bytesRead = input.Read(buffer, 0, buffer.Length)) > 0)
                {
                    output.Write(buffer, 0, bytesRead);
                    downloadedBytes += bytesRead;
                    int percent = totalBytes > 0
                        ? (int)Math.Min(60, downloadedBytes * 60L / totalBytes)
                        : -1;
                    string status = totalBytes > 0
                        ? string.Format("Descargando... {0}%", (int)(downloadedBytes * 100L / totalBytes))
                        : "Descargando la actualización...";
                    ReportUpdateProgress(status, percent);
                }
            }
        }

        private void UpdatePackageVersions(string packageRoot, string version)
        {
            string[] manifestPaths = new string[]
            {
                Path.Combine(packageRoot, "package.json"),
                Path.Combine(packageRoot, "packages", "server", "package.json"),
                Path.Combine(packageRoot, "packages", "remote", "package.json"),
                Path.Combine(packageRoot, "packages", "shared", "package.json"),
                Path.Combine(packageRoot, "packages", "extension", "package.json")
            };
            Regex versionPattern = new Regex("(?m)^(\\s*\\\"version\\\"\\s*:\\s*\\\")[^\\\"]+(\\\"\\s*,?)");

            foreach (string manifestPath in manifestPaths)
            {
                if (!File.Exists(manifestPath))
                {
                    throw new FileNotFoundException("Falta un manifiesto de versión en el paquete descargado.", manifestPath);
                }

                string manifest = File.ReadAllText(manifestPath);
                if (!versionPattern.IsMatch(manifest))
                {
                    throw new InvalidDataException("No se encontró la versión en " + Path.GetFileName(manifestPath) + ".");
                }

                string updatedManifest = versionPattern.Replace(
                    manifest,
                    delegate(Match match)
                    {
                        return match.Groups[1].Value + version + match.Groups[2].Value;
                    },
                    1
                );
                File.WriteAllText(manifestPath, updatedManifest, new UTF8Encoding(false));
            }
        }

        private void CopyDirectory(string sourceDir, string destDir)
        {
            Directory.CreateDirectory(destDir);
            foreach (string file in Directory.GetFiles(sourceDir))
            {
                string fileName = Path.GetFileName(file);
                if (fileName.Equals("Vinttea.exe", StringComparison.OrdinalIgnoreCase))
                {
                    string oldExe = Path.Combine(destDir, "Vinttea.exe.old");
                    try { if (File.Exists(oldExe)) File.Delete(oldExe); } catch { }
                    try { File.Move(Path.Combine(destDir, "Vinttea.exe"), oldExe); } catch { }
                }

                string destFile = Path.Combine(destDir, fileName);
                File.Copy(file, destFile, true);
            }

            foreach (string dir in Directory.GetDirectories(sourceDir))
            {
                string dirName = Path.GetFileName(dir);
                if (dirName.Equals(".git", StringComparison.OrdinalIgnoreCase) ||
                    dirName.Equals("node_modules", StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }
                CopyDirectory(dir, Path.Combine(destDir, dirName));
            }
        }

        private void StartSingleInstanceListener()
        {
            try
            {
                bool createdNew;
                showWindowEvent = new EventWaitHandle(false, EventResetMode.AutoReset, Program.ShowWindowEventName, out createdNew);
                Thread listenerThread = new Thread(() =>
                {
                    while (!isExiting)
                    {
                        try
                        {
                            if (showWindowEvent.WaitOne())
                            {
                                if (isExiting) break;
                                if (!this.IsDisposed && this.IsHandleCreated)
                                {
                                    this.BeginInvoke(new Action(() => RestoreFromTray()));
                                }
                            }
                        }
                        catch
                        {
                            break;
                        }
                    }
                });
                listenerThread.IsBackground = true;
                listenerThread.Start();
            }
            catch { }
        }

        private void RestoreFromTray()
        {
            this.Show();
            if (this.WindowState == FormWindowState.Minimized)
            {
                this.WindowState = FormWindowState.Normal;
            }
            this.Activate();
            this.BringToFront();
            try
            {
                SetForegroundWindow(this.Handle);
            }
            catch { }
        }

        private void ExitApplication()
        {
            isExiting = true;
            if (showWindowEvent != null)
            {
                try
                {
                    showWindowEvent.Set();
                    showWindowEvent.Dispose();
                }
                catch { }
                showWindowEvent = null;
            }
            StopServer();
            if (trayIcon != null)
            {
                trayIcon.Visible = false;
                trayIcon.Dispose();
            }
            Application.Exit();
        }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            if (updateInProgress)
            {
                e.Cancel = true;
                MessageBox.Show(
                    "Esperá a que termine la actualización antes de cerrar Vinttea.",
                    "Actualización en curso",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information
                );
                return;
            }

            ExitApplication();
            base.OnFormClosing(e);
        }
    }
}
