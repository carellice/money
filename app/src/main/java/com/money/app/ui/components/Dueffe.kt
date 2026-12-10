package com.money.app.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.money.app.ui.theme.DueffeLineStrong
import com.money.app.ui.theme.DueffePrimaryStrong
import com.money.app.ui.theme.Ink
import com.money.app.ui.theme.LocalBlobTime
import com.money.app.ui.theme.Ui
import kotlin.math.cos
import kotlin.math.sin

/** Dueffe "Reveal" curve: entrances of pages and details. */
val DueffeReveal = CubicBezierEasing(0.22f, 0.78f, 0.16f, 1f)

/** Card: vertical gradient from Surface High to Surface, 1px gold line, radius 26, no shadow. */
@Composable
internal fun SoftCardDueffe(modifier: Modifier, color: Color, padding: Dp, content: @Composable ColumnScope.() -> Unit) {
    val c = Ui.colors
    val shape = RoundedCornerShape(26.dp)
    // A custom colour keeps a solid fill: its text is dark Ink, which needs the light colour behind it.
    val fill = if (color == c.surface) Brush.verticalGradient(listOf(c.surfaceHigh, c.surface))
    else Brush.verticalGradient(listOf(color, lerp(color, Color.Black, 0.12f)))
    Column(
        modifier
            .fillMaxWidth()
            .clip(shape)
            .background(fill)
            .border(1.dp, if (color == c.surface) c.line else Color.Transparent, shape)
            .padding(padding),
        content = content,
    )
}

/** Gold gradient at 135°, from the accent to Primary Strong. */
fun goldBrush(accent: Color) = Brush.linearGradient(listOf(accent, lerp(accent, DueffePrimaryStrong, 0.7f)), Offset.Zero, Offset.Infinite)

/** Main button: gold gradient, On Primary text, radius 18. */
@Composable
internal fun PrimaryButtonDueffe(text: String, onClick: () -> Unit, modifier: Modifier, enabled: Boolean, color: Color, icon: ImageVector?) {
    val c = Ui.colors
    val shape = RoundedCornerShape(18.dp)
    val fg = if (enabled) Ink else c.inkFaint
    Row(
        modifier
            .fillMaxWidth()
            .height(56.dp)
            .bouncyClick(enabled = enabled, pressedScale = 0.95f, onClick = onClick)
            .clip(shape)
            .then(if (enabled) Modifier.background(goldBrush(color)) else Modifier.background(c.surface).border(1.dp, DueffeLineStrong, shape)),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        icon?.let {
            Icon(it, contentDescription = null, tint = fg, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(8.dp))
        }
        Text(text, style = Ui.type.label.copy(fontSize = 16.sp), color = fg, maxLines = 1)
    }
}

/** Chip: Surface pill with a line border, solid gold when selected, colours in 260ms. */
@Composable
internal fun PillDueffe(text: String, selected: Boolean, onClick: () -> Unit, modifier: Modifier, color: Color, icon: ImageVector?, leading: (@Composable () -> Unit)?) {
    val c = Ui.colors
    val bg by animateColorAsState(if (selected) color else c.surface, androidx.compose.animation.core.tween(260), label = "chipBg")
    val fg by animateColorAsState(if (selected) Ink else c.ink, androidx.compose.animation.core.tween(260), label = "chipFg")
    val line by animateColorAsState(if (selected) color else c.line, androidx.compose.animation.core.tween(260), label = "chipLine")
    Row(
        modifier
            .bouncyClick(pressedScale = 0.92f, onClick = onClick)
            .clip(CircleShape)
            .background(bg)
            .border(1.dp, line, CircleShape)
            .padding(horizontal = 14.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        leading?.let {
            it()
            Spacer(Modifier.width(8.dp))
        }
        icon?.let {
            Icon(it, contentDescription = null, tint = fg, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(6.dp))
        }
        Text(text, style = Ui.type.label, color = fg, maxLines = 1)
    }
}

/** Round button: Surface with a line border; a custom [background] fills it. */
@Composable
internal fun RoundIconButtonDueffe(icon: ImageVector, onClick: () -> Unit, modifier: Modifier, background: Color, tint: Color, size: Dp, contentDescription: String?) {
    val c = Ui.colors
    val plain = background == c.surfaceHigh
    Box(
        modifier
            .size(size)
            .bouncyClick(onClick = onClick)
            .clip(CircleShape)
            .background(if (plain) c.surface else background)
            .border(1.dp, if (plain) c.line else Color.Transparent, CircleShape),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, contentDescription = contentDescription, tint = tint, modifier = Modifier.size(size * 0.5f))
    }
}

/** Page title with the hand-drawn underline in Primary Strong, traced on entry, as in Kanso and Dueffe Home. */
@Composable
internal fun DueffeTitle(title: String, modifier: Modifier) {
    val draw = androidx.compose.runtime.remember(title) { androidx.compose.animation.core.Animatable(0f) }
    androidx.compose.runtime.LaunchedEffect(title) { draw.animateTo(1f, androidx.compose.animation.core.tween(720, delayMillis = 260, easing = DueffeReveal)) }
    Box(modifier) {
        Text(
            title, style = Ui.type.title, color = Ui.colors.ink, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
            modifier = Modifier.padding(bottom = 6.dp).drawBehind {
                val y = size.height + 3.dp.toPx()
                val end = size.width * 0.62f
                val path = androidx.compose.ui.graphics.Path().apply {
                    moveTo(0f, y)
                    quadraticTo(end * 0.5f, y + 4.dp.toPx(), end, y - 2.dp.toPx())
                }
                val measure = androidx.compose.ui.graphics.PathMeasure().apply { setPath(path, false) }
                val part = androidx.compose.ui.graphics.Path()
                measure.getSegment(0f, measure.length * draw.value, part, true)
                drawPath(part, DueffePrimaryStrong, style = androidx.compose.ui.graphics.drawscope.Stroke(2.6.dp.toPx(), cap = androidx.compose.ui.graphics.StrokeCap.Round))
            },
        )
    }
}

/**
 * Aurora of the Dueffe design system (Dueffe Home, Kanso): three gold and amber nebulae drifting in 32s and
 * 34 grains of ivory dust rising and twinkling, on the near-black page.
 */
@Composable
fun Modifier.aurora(): Modifier {
    val time = LocalBlobTime.current
    return drawBehind {
        drawRect(DueffeBg)
        val a = time.value * (2f * Math.PI.toFloat() / 32f)
        val w = size.width
        val h = size.height
        nebula(Offset(w * (0.18f + 0.14f * cos(a)), h * 0.06f + 50f * sin(a * 2)), w * 0.95f, Color(0x38FFB800))
        nebula(Offset(w * (0.95f + 0.08f * sin(a)), h * (0.38f + 0.05f * cos(a))), w * 0.75f, Color(0x24FFD84D))
        nebula(Offset(w * (0.35f + 0.2f * sin(a + 1.3f)), h * (0.92f + 0.04f * sin(a * 3))), w * 1.05f, Color(0x1F8A5A00))
        val phase = (a / (2f * Math.PI.toFloat())) % 1f
        dust.forEach { d ->
            val y = ((d[1] - phase * d[2]) % 1f + 1f) % 1f
            val twinkle = 0.5f + 0.5f * sin(a * 6 * d[2] + d[0] * 20)
            drawCircle(
                DueffeSecondary.copy(alpha = 0.08f + 0.28f * twinkle * (1f - y * 0.6f)),
                radius = d[3] * density,
                center = Offset(w * d[0] + 14f * sin(a * 2 + d[1] * 9), h * y),
            )
        }
    }
}

private val DueffeBg = Color(0xFF050505)
private val DueffeSecondary = Color(0xFFFFF0AD)

/** x, y, speed, radius of each grain: the same pseudo-random seeds as Dueffe Home. */
private val dust = List(34) { i -> floatArrayOf(seed(i * 3 + 1), seed(i * 7 + 2), 0.35f + seed(i * 11 + 3), 0.6f + seed(i * 5 + 4) * 1.8f) }

private fun seed(i: Int): Float {
    val v = sin(i * 12.9898f) * 43758.547f
    return v - kotlin.math.floor(v)
}

private fun androidx.compose.ui.graphics.drawscope.DrawScope.nebula(center: Offset, radius: Float, color: Color) =
    drawCircle(Brush.radialGradient(listOf(color, Color.Transparent), center, radius), radius, center)
