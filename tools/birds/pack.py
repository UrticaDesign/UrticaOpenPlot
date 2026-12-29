"""Pakker punktlister til korte tekster. core/skeletonPlates.js pakker dem ut igjen.

Hver linje starter fra der den forrige sluttet. Tallene er forskjellen fra punktet før, i siffer med grunntall 44:
de første 44 tegnene avslutter et tall, de neste 44 betyr at det kommer flere siffer. Et mellomrom skiller linjene.
"""
SIGNS = ''.join(chr(c) for c in range(33, 127) if chr(c) not in '\'"\\`$<')[:88]


def pack(lines):
    out, x, y = [], 0, 0
    for line in lines:
        word = ''
        for px, py in line:
            px, py = int(round(px)), int(round(py))
            for v in (px - x, py - y):
                v = 2 * v if v >= 0 else -2 * v - 1
                while v >= 44:
                    word += SIGNS[44 + v % 44]
                    v //= 44
                word += SIGNS[v]
            x, y = px, py
        out.append(word)
    return ' '.join(out)


def unpack(text):
    lines, x, y = [], 0, 0
    for word in text.split(' '):
        values, v, unit = [], 0, 1
        for c in word:
            n = SIGNS.index(c)
            v += n % 44 * unit
            unit *= 44
            if n < 44:
                values.append(-(v + 1) // 2 if v % 2 else v // 2)
                v, unit = 0, 1
        line = []
        for i in range(0, len(values), 2):
            x, y = x + values[i], y + values[i + 1]
            line.append((x, y))
        if line:
            lines.append(line)
    return lines
