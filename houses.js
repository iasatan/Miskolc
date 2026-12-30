/* Épületek a játékhoz. A három környező gyűrű (közeli, középső, távoli) háttérszálon készül, a messzi házak sima tömbök ugyanazokkal a színekkel.
   Saját készlet, külső modell nélkül. A feliratok betűi: Helvetiker Bold (a three.js r128 csomagjából, MAgenta Ltd., MgOpen licenc). Háromszögelés: earcut 2.2.4 (Mapbox, ISC licenc). */
window.HOUSES=(()=>{
const CORE=function(){'use strict';
const EAR=(()=>{const module={exports:{}};'use strict';

module.exports = earcut;
module.exports.default = earcut;

function earcut(data, holeIndices, dim) {

    dim = dim || 2;

    var hasHoles = holeIndices && holeIndices.length,
        outerLen = hasHoles ? holeIndices[0] * dim : data.length,
        outerNode = linkedList(data, 0, outerLen, dim, true),
        triangles = [];

    if (!outerNode || outerNode.next === outerNode.prev) return triangles;

    var minX, minY, maxX, maxY, x, y, invSize;

    if (hasHoles) outerNode = eliminateHoles(data, holeIndices, outerNode, dim);

    // if the shape is not too simple, we'll use z-order curve hash later; calculate polygon bbox
    if (data.length > 80 * dim) {
        minX = maxX = data[0];
        minY = maxY = data[1];

        for (var i = dim; i < outerLen; i += dim) {
            x = data[i];
            y = data[i + 1];
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
        }

        // minX, minY and invSize are later used to transform coords into integers for z-order calculation
        invSize = Math.max(maxX - minX, maxY - minY);
        invSize = invSize !== 0 ? 32767 / invSize : 0;
    }

    earcutLinked(outerNode, triangles, dim, minX, minY, invSize, 0);

    return triangles;
}

// create a circular doubly linked list from polygon points in the specified winding order
function linkedList(data, start, end, dim, clockwise) {
    var i, last;

    if (clockwise === (signedArea(data, start, end, dim) > 0)) {
        for (i = start; i < end; i += dim) last = insertNode(i, data[i], data[i + 1], last);
    } else {
        for (i = end - dim; i >= start; i -= dim) last = insertNode(i, data[i], data[i + 1], last);
    }

    if (last && equals(last, last.next)) {
        removeNode(last);
        last = last.next;
    }

    return last;
}

// eliminate colinear or duplicate points
function filterPoints(start, end) {
    if (!start) return start;
    if (!end) end = start;

    var p = start,
        again;
    do {
        again = false;

        if (!p.steiner && (equals(p, p.next) || area(p.prev, p, p.next) === 0)) {
            removeNode(p);
            p = end = p.prev;
            if (p === p.next) break;
            again = true;

        } else {
            p = p.next;
        }
    } while (again || p !== end);

    return end;
}

// main ear slicing loop which triangulates a polygon (given as a linked list)
function earcutLinked(ear, triangles, dim, minX, minY, invSize, pass) {
    if (!ear) return;

    // interlink polygon nodes in z-order
    if (!pass && invSize) indexCurve(ear, minX, minY, invSize);

    var stop = ear,
        prev, next;

    // iterate through ears, slicing them one by one
    while (ear.prev !== ear.next) {
        prev = ear.prev;
        next = ear.next;

        if (invSize ? isEarHashed(ear, minX, minY, invSize) : isEar(ear)) {
            // cut off the triangle
            triangles.push(prev.i / dim | 0);
            triangles.push(ear.i / dim | 0);
            triangles.push(next.i / dim | 0);

            removeNode(ear);

            // skipping the next vertex leads to less sliver triangles
            ear = next.next;
            stop = next.next;

            continue;
        }

        ear = next;

        // if we looped through the whole remaining polygon and can't find any more ears
        if (ear === stop) {
            // try filtering points and slicing again
            if (!pass) {
                earcutLinked(filterPoints(ear), triangles, dim, minX, minY, invSize, 1);

            // if this didn't work, try curing all small self-intersections locally
            } else if (pass === 1) {
                ear = cureLocalIntersections(filterPoints(ear), triangles, dim);
                earcutLinked(ear, triangles, dim, minX, minY, invSize, 2);

            // as a last resort, try splitting the remaining polygon into two
            } else if (pass === 2) {
                splitEarcut(ear, triangles, dim, minX, minY, invSize);
            }

            break;
        }
    }
}

// check whether a polygon node forms a valid ear with adjacent nodes
function isEar(ear) {
    var a = ear.prev,
        b = ear,
        c = ear.next;

    if (area(a, b, c) >= 0) return false; // reflex, can't be an ear

    // now make sure we don't have other points inside the potential ear
    var ax = a.x, bx = b.x, cx = c.x, ay = a.y, by = b.y, cy = c.y;

    // triangle bbox; min & max are calculated like this for speed
    var x0 = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx),
        y0 = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy),
        x1 = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx),
        y1 = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy);

    var p = c.next;
    while (p !== a) {
        if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 &&
            pointInTriangle(ax, ay, bx, by, cx, cy, p.x, p.y) &&
            area(p.prev, p, p.next) >= 0) return false;
        p = p.next;
    }

    return true;
}

function isEarHashed(ear, minX, minY, invSize) {
    var a = ear.prev,
        b = ear,
        c = ear.next;

    if (area(a, b, c) >= 0) return false; // reflex, can't be an ear

    var ax = a.x, bx = b.x, cx = c.x, ay = a.y, by = b.y, cy = c.y;

    // triangle bbox; min & max are calculated like this for speed
    var x0 = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx),
        y0 = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy),
        x1 = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx),
        y1 = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy);

    // z-order range for the current triangle bbox;
    var minZ = zOrder(x0, y0, minX, minY, invSize),
        maxZ = zOrder(x1, y1, minX, minY, invSize);

    var p = ear.prevZ,
        n = ear.nextZ;

    // look for points inside the triangle in both directions
    while (p && p.z >= minZ && n && n.z <= maxZ) {
        if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && p !== a && p !== c &&
            pointInTriangle(ax, ay, bx, by, cx, cy, p.x, p.y) && area(p.prev, p, p.next) >= 0) return false;
        p = p.prevZ;

        if (n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1 && n !== a && n !== c &&
            pointInTriangle(ax, ay, bx, by, cx, cy, n.x, n.y) && area(n.prev, n, n.next) >= 0) return false;
        n = n.nextZ;
    }

    // look for remaining points in decreasing z-order
    while (p && p.z >= minZ) {
        if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && p !== a && p !== c &&
            pointInTriangle(ax, ay, bx, by, cx, cy, p.x, p.y) && area(p.prev, p, p.next) >= 0) return false;
        p = p.prevZ;
    }

    // look for remaining points in increasing z-order
    while (n && n.z <= maxZ) {
        if (n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1 && n !== a && n !== c &&
            pointInTriangle(ax, ay, bx, by, cx, cy, n.x, n.y) && area(n.prev, n, n.next) >= 0) return false;
        n = n.nextZ;
    }

    return true;
}

// go through all polygon nodes and cure small local self-intersections
function cureLocalIntersections(start, triangles, dim) {
    var p = start;
    do {
        var a = p.prev,
            b = p.next.next;

        if (!equals(a, b) && intersects(a, p, p.next, b) && locallyInside(a, b) && locallyInside(b, a)) {

            triangles.push(a.i / dim | 0);
            triangles.push(p.i / dim | 0);
            triangles.push(b.i / dim | 0);

            // remove two nodes involved
            removeNode(p);
            removeNode(p.next);

            p = start = b;
        }
        p = p.next;
    } while (p !== start);

    return filterPoints(p);
}

// try splitting polygon into two and triangulate them independently
function splitEarcut(start, triangles, dim, minX, minY, invSize) {
    // look for a valid diagonal that divides the polygon into two
    var a = start;
    do {
        var b = a.next.next;
        while (b !== a.prev) {
            if (a.i !== b.i && isValidDiagonal(a, b)) {
                // split the polygon in two by the diagonal
                var c = splitPolygon(a, b);

                // filter colinear points around the cuts
                a = filterPoints(a, a.next);
                c = filterPoints(c, c.next);

                // run earcut on each half
                earcutLinked(a, triangles, dim, minX, minY, invSize, 0);
                earcutLinked(c, triangles, dim, minX, minY, invSize, 0);
                return;
            }
            b = b.next;
        }
        a = a.next;
    } while (a !== start);
}

// link every hole into the outer loop, producing a single-ring polygon without holes
function eliminateHoles(data, holeIndices, outerNode, dim) {
    var queue = [],
        i, len, start, end, list;

    for (i = 0, len = holeIndices.length; i < len; i++) {
        start = holeIndices[i] * dim;
        end = i < len - 1 ? holeIndices[i + 1] * dim : data.length;
        list = linkedList(data, start, end, dim, false);
        if (list === list.next) list.steiner = true;
        queue.push(getLeftmost(list));
    }

    queue.sort(compareX);

    // process holes from left to right
    for (i = 0; i < queue.length; i++) {
        outerNode = eliminateHole(queue[i], outerNode);
    }

    return outerNode;
}

function compareX(a, b) {
    return a.x - b.x;
}

// find a bridge between vertices that connects hole with an outer ring and and link it
function eliminateHole(hole, outerNode) {
    var bridge = findHoleBridge(hole, outerNode);
    if (!bridge) {
        return outerNode;
    }

    var bridgeReverse = splitPolygon(bridge, hole);

    // filter collinear points around the cuts
    filterPoints(bridgeReverse, bridgeReverse.next);
    return filterPoints(bridge, bridge.next);
}

// David Eberly's algorithm for finding a bridge between hole and outer polygon
function findHoleBridge(hole, outerNode) {
    var p = outerNode,
        hx = hole.x,
        hy = hole.y,
        qx = -Infinity,
        m;

    // find a segment intersected by a ray from the hole's leftmost point to the left;
    // segment's endpoint with lesser x will be potential connection point
    do {
        if (hy <= p.y && hy >= p.next.y && p.next.y !== p.y) {
            var x = p.x + (hy - p.y) * (p.next.x - p.x) / (p.next.y - p.y);
            if (x <= hx && x > qx) {
                qx = x;
                m = p.x < p.next.x ? p : p.next;
                if (x === hx) return m; // hole touches outer segment; pick leftmost endpoint
            }
        }
        p = p.next;
    } while (p !== outerNode);

    if (!m) return null;

    // look for points inside the triangle of hole point, segment intersection and endpoint;
    // if there are no points found, we have a valid connection;
    // otherwise choose the point of the minimum angle with the ray as connection point

    var stop = m,
        mx = m.x,
        my = m.y,
        tanMin = Infinity,
        tan;

    p = m;

    do {
        if (hx >= p.x && p.x >= mx && hx !== p.x &&
                pointInTriangle(hy < my ? hx : qx, hy, mx, my, hy < my ? qx : hx, hy, p.x, p.y)) {

            tan = Math.abs(hy - p.y) / (hx - p.x); // tangential

            if (locallyInside(p, hole) &&
                (tan < tanMin || (tan === tanMin && (p.x > m.x || (p.x === m.x && sectorContainsSector(m, p)))))) {
                m = p;
                tanMin = tan;
            }
        }

        p = p.next;
    } while (p !== stop);

    return m;
}

// whether sector in vertex m contains sector in vertex p in the same coordinates
function sectorContainsSector(m, p) {
    return area(m.prev, m, p.prev) < 0 && area(p.next, m, m.next) < 0;
}

// interlink polygon nodes in z-order
function indexCurve(start, minX, minY, invSize) {
    var p = start;
    do {
        if (p.z === 0) p.z = zOrder(p.x, p.y, minX, minY, invSize);
        p.prevZ = p.prev;
        p.nextZ = p.next;
        p = p.next;
    } while (p !== start);

    p.prevZ.nextZ = null;
    p.prevZ = null;

    sortLinked(p);
}

// Simon Tatham's linked list merge sort algorithm
// http://www.chiark.greenend.org.uk/~sgtatham/algorithms/listsort.html
function sortLinked(list) {
    var i, p, q, e, tail, numMerges, pSize, qSize,
        inSize = 1;

    do {
        p = list;
        list = null;
        tail = null;
        numMerges = 0;

        while (p) {
            numMerges++;
            q = p;
            pSize = 0;
            for (i = 0; i < inSize; i++) {
                pSize++;
                q = q.nextZ;
                if (!q) break;
            }
            qSize = inSize;

            while (pSize > 0 || (qSize > 0 && q)) {

                if (pSize !== 0 && (qSize === 0 || !q || p.z <= q.z)) {
                    e = p;
                    p = p.nextZ;
                    pSize--;
                } else {
                    e = q;
                    q = q.nextZ;
                    qSize--;
                }

                if (tail) tail.nextZ = e;
                else list = e;

                e.prevZ = tail;
                tail = e;
            }

            p = q;
        }

        tail.nextZ = null;
        inSize *= 2;

    } while (numMerges > 1);

    return list;
}

// z-order of a point given coords and inverse of the longer side of data bbox
function zOrder(x, y, minX, minY, invSize) {
    // coords are transformed into non-negative 15-bit integer range
    x = (x - minX) * invSize | 0;
    y = (y - minY) * invSize | 0;

    x = (x | (x << 8)) & 0x00FF00FF;
    x = (x | (x << 4)) & 0x0F0F0F0F;
    x = (x | (x << 2)) & 0x33333333;
    x = (x | (x << 1)) & 0x55555555;

    y = (y | (y << 8)) & 0x00FF00FF;
    y = (y | (y << 4)) & 0x0F0F0F0F;
    y = (y | (y << 2)) & 0x33333333;
    y = (y | (y << 1)) & 0x55555555;

    return x | (y << 1);
}

// find the leftmost node of a polygon ring
function getLeftmost(start) {
    var p = start,
        leftmost = start;
    do {
        if (p.x < leftmost.x || (p.x === leftmost.x && p.y < leftmost.y)) leftmost = p;
        p = p.next;
    } while (p !== start);

    return leftmost;
}

// check if a point lies within a convex triangle
function pointInTriangle(ax, ay, bx, by, cx, cy, px, py) {
    return (cx - px) * (ay - py) >= (ax - px) * (cy - py) &&
           (ax - px) * (by - py) >= (bx - px) * (ay - py) &&
           (bx - px) * (cy - py) >= (cx - px) * (by - py);
}

// check if a diagonal between two polygon nodes is valid (lies in polygon interior)
function isValidDiagonal(a, b) {
    return a.next.i !== b.i && a.prev.i !== b.i && !intersectsPolygon(a, b) && // dones't intersect other edges
           (locallyInside(a, b) && locallyInside(b, a) && middleInside(a, b) && // locally visible
            (area(a.prev, a, b.prev) || area(a, b.prev, b)) || // does not create opposite-facing sectors
            equals(a, b) && area(a.prev, a, a.next) > 0 && area(b.prev, b, b.next) > 0); // special zero-length case
}

// signed area of a triangle
function area(p, q, r) {
    return (q.y - p.y) * (r.x - q.x) - (q.x - p.x) * (r.y - q.y);
}

// check if two points are equal
function equals(p1, p2) {
    return p1.x === p2.x && p1.y === p2.y;
}

// check if two segments intersect
function intersects(p1, q1, p2, q2) {
    var o1 = sign(area(p1, q1, p2));
    var o2 = sign(area(p1, q1, q2));
    var o3 = sign(area(p2, q2, p1));
    var o4 = sign(area(p2, q2, q1));

    if (o1 !== o2 && o3 !== o4) return true; // general case

    if (o1 === 0 && onSegment(p1, p2, q1)) return true; // p1, q1 and p2 are collinear and p2 lies on p1q1
    if (o2 === 0 && onSegment(p1, q2, q1)) return true; // p1, q1 and q2 are collinear and q2 lies on p1q1
    if (o3 === 0 && onSegment(p2, p1, q2)) return true; // p2, q2 and p1 are collinear and p1 lies on p2q2
    if (o4 === 0 && onSegment(p2, q1, q2)) return true; // p2, q2 and q1 are collinear and q1 lies on p2q2

    return false;
}

// for collinear points p, q, r, check if point q lies on segment pr
function onSegment(p, q, r) {
    return q.x <= Math.max(p.x, r.x) && q.x >= Math.min(p.x, r.x) && q.y <= Math.max(p.y, r.y) && q.y >= Math.min(p.y, r.y);
}

function sign(num) {
    return num > 0 ? 1 : num < 0 ? -1 : 0;
}

// check if a polygon diagonal intersects any polygon segments
function intersectsPolygon(a, b) {
    var p = a;
    do {
        if (p.i !== a.i && p.next.i !== a.i && p.i !== b.i && p.next.i !== b.i &&
                intersects(p, p.next, a, b)) return true;
        p = p.next;
    } while (p !== a);

    return false;
}

// check if a polygon diagonal is locally inside the polygon
function locallyInside(a, b) {
    return area(a.prev, a, a.next) < 0 ?
        area(a, b, a.next) >= 0 && area(a, a.prev, b) >= 0 :
        area(a, b, a.prev) < 0 || area(a, a.next, b) < 0;
}

// check if the middle point of a polygon diagonal is inside the polygon
function middleInside(a, b) {
    var p = a,
        inside = false,
        px = (a.x + b.x) / 2,
        py = (a.y + b.y) / 2;
    do {
        if (((p.y > py) !== (p.next.y > py)) && p.next.y !== p.y &&
                (px < (p.next.x - p.x) * (py - p.y) / (p.next.y - p.y) + p.x))
            inside = !inside;
        p = p.next;
    } while (p !== a);

    return inside;
}

// link two polygon vertices with a bridge; if the vertices belong to the same ring, it splits polygon into two;
// if one belongs to the outer ring and another to a hole, it merges it into a single ring
function splitPolygon(a, b) {
    var a2 = new Node(a.i, a.x, a.y),
        b2 = new Node(b.i, b.x, b.y),
        an = a.next,
        bp = b.prev;

    a.next = b;
    b.prev = a;

    a2.next = an;
    an.prev = a2;

    b2.next = a2;
    a2.prev = b2;

    bp.next = b2;
    b2.prev = bp;

    return b2;
}

// create a node and optionally link it with previous one (in a circular doubly linked list)
function insertNode(i, x, y, last) {
    var p = new Node(i, x, y);

    if (!last) {
        p.prev = p;
        p.next = p;

    } else {
        p.next = last.next;
        p.prev = last;
        last.next.prev = p;
        last.next = p;
    }
    return p;
}

function removeNode(p) {
    p.next.prev = p.prev;
    p.prev.next = p.next;

    if (p.prevZ) p.prevZ.nextZ = p.nextZ;
    if (p.nextZ) p.nextZ.prevZ = p.prevZ;
}

function Node(i, x, y) {
    // vertex index in coordinates array
    this.i = i;

    // vertex coordinates
    this.x = x;
    this.y = y;

    // previous and next vertex nodes in a polygon ring
    this.prev = null;
    this.next = null;

    // z-order curve value
    this.z = 0;

    // previous and next nodes in z-order
    this.prevZ = null;
    this.nextZ = null;

    // indicates whether this is a steiner point
    this.steiner = false;
}

// return a percentage difference between the polygon area and its triangulation area;
// used to verify correctness of triangulation
earcut.deviation = function (data, holeIndices, dim, triangles) {
    var hasHoles = holeIndices && holeIndices.length;
    var outerLen = hasHoles ? holeIndices[0] * dim : data.length;

    var polygonArea = Math.abs(signedArea(data, 0, outerLen, dim));
    if (hasHoles) {
        for (var i = 0, len = holeIndices.length; i < len; i++) {
            var start = holeIndices[i] * dim;
            var end = i < len - 1 ? holeIndices[i + 1] * dim : data.length;
            polygonArea -= Math.abs(signedArea(data, start, end, dim));
        }
    }

    var trianglesArea = 0;
    for (i = 0; i < triangles.length; i += 3) {
        var a = triangles[i] * dim;
        var b = triangles[i + 1] * dim;
        var c = triangles[i + 2] * dim;
        trianglesArea += Math.abs(
            (data[a] - data[c]) * (data[b + 1] - data[a + 1]) -
            (data[a] - data[b]) * (data[c + 1] - data[a + 1]));
    }

    return polygonArea === 0 && trianglesArea === 0 ? 0 :
        Math.abs((trianglesArea - polygonArea) / polygonArea);
};

function signedArea(data, start, end, dim) {
    var sum = 0;
    for (var i = start, j = end - dim; i < end; i += dim) {
        sum += (data[j] - data[i]) * (data[i + 1] + data[j + 1]);
        j = i;
    }
    return sum;
}

// turn a polygon in a multi-dimensional array form (e.g. as in GeoJSON) into a form Earcut accepts
earcut.flatten = function (data) {
    var dim = data[0][0].length,
        result = {vertices: [], holes: [], dimensions: dim},
        holeIndex = 0;

    for (var i = 0; i < data.length; i++) {
        for (var j = 0; j < data[i].length; j++) {
            for (var d = 0; d < dim; d++) result.vertices.push(data[i][j][d]);
        }
        if (i > 0) {
            holeIndex += data[i - 1].length;
            result.holes.push(holeIndex);
        }
    }
    return result;
};
;return module.exports;})();
const THREE={Vector2:class{constructor(x,y){this.x=x;this.y=y;}},ShapeUtils:{isClockWise(p){let a=0;for(let n=p.length,i=n-1,j=0;j<n;i=j++)a+=p[i].x*p[j].y-p[j].x*p[i].y;return a<0;},
 triangulateShape(c,hs){const v=[],h=[],o=[];for(const p of c)v.push(p.x,p.y);for(const q of hs){h.push(v.length/2);for(const p of q)v.push(p.x,p.y);}const t=EAR(v,h);for(let i=0;i<t.length;i+=3)o.push([t[i],t[i+1],t[i+2]]);return o;}}};
const WH=0,GLYPH={"A":[1056,[579,967,479,984,421,954,421,954,387,907,16,136,16,136,446,421,507,550,564,417,446,421,16,136,16,136,14,64,64,15,64,15,179,-26,220,-7,220,-7,255,36,336,191,679,193,793,-7,821,-25,821,-25,907,-12,979,33,979,33,1001,64,1008,93,1008,93,981,179,621,919,621,919,579,967,421,954,421,954,16,136,507,550,564,417,16,136,64,15,64,15,220,-7,336,191,679,193,821,-25,979,33,979,33,1008,93,621,919,621,919,421,954,507,550,564,417,64,15,336,191,679,193,979,33,621,919,621,919,507,550,567,436,564,417,336,191,679,193,679,193,621,919,567,436,567,436,564,417,679,193],[[479,984,421,954,387,907,16,136,14,64,64,15,179,-26,220,-7,255,36,336,191,679,193,793,-7,821,-25,907,-12,979,33,1001,64,1008,93,981,179,621,919,579,967],[507,550,567,436,564,417,446,421]]],"B":[910,[579,981,107,981,63,950,63,950,43,879,43,121,536,623,407,595,386,564,386,564,377,507,387,450,387,450,408,421,450,404,43,121,57,36,93,2,93,2,179,-12,521,-12,521,-12,679,32,750,87,750,87,796,150,840,293,840,293,827,407,769,521,769,521,813,679,805,750,805,750,772,836,693,924,693,924,579,981,63,950,63,950,43,121,303,721,536,623,386,564,387,450,387,450,450,404,550,397,307,256,303,721,43,121,43,121,93,2,521,-12,521,-12,750,87,840,293,769,521,805,750,693,924,693,924,63,950,303,721,536,623,387,450,550,397,550,259,307,256,43,121,43,121,521,-12,840,293,693,924,303,721,479,729,552,664,536,623,550,397,550,259,43,121,840,293,693,924,479,729,542,707,552,664,550,397,569,379,580,321,550,259,840,293,769,521,693,924,542,707,552,664,569,379,580,321,580,321,840,293,769,521,769,521,542,707,552,664,552,664,580,321,769,521],[[107,981,63,950,43,879,43,121,57,36,93,2,179,-12,521,-12,679,32,750,87,796,150,840,293,827,407,769,521,813,679,805,750,772,836,693,924,579,981],[303,721,479,729,542,707,552,664,536,623,407,595,386,564,377,507,387,450,408,421,450,404,550,397,569,379,580,321,550,259,307,256]]],"C":[941,[736,955,607,992,493,994,493,994,279,928,207,882,207,882,118,793,58,693,58,693,31,607,29,393,29,393,91,221,207,92,207,92,279,44,407,-10,407,-10,479,-26,607,-26,607,-26,736,16,856,93,856,93,882,150,856,221,856,221,807,284,764,313,764,313,722,307,607,245,607,725,736,660,793,675,793,675,869,764,883,821,883,821,836,897,736,955,736,955,493,994,207,882,207,882,58,693,29,393,29,393,207,92,407,-10,407,-10,607,-26,856,93,856,93,856,221,764,313,607,725,793,675,883,821,883,821,736,955,207,882,29,393,407,-10,856,93,856,93,764,313,607,245,536,736,607,725,883,821,856,93,607,245,536,236,464,726,536,736,883,821,856,93,536,236,464,246,464,726,883,821,207,882,29,393,856,93,464,246,393,695,464,726,207,882,29,393,464,246,393,278,340,650,393,695,207,882,29,393,393,278,303,379,287,550,340,650,207,882,29,393,303,379,286,436,286,436,287,550,207,882,207,882,29,393,286,436],[[493,994,279,928,207,882,118,793,58,693,31,607,29,393,91,221,207,92,279,44,407,-10,479,-26,607,-26,736,16,856,93,882,150,856,221,807,284,764,313,722,307,607,245,536,236,464,246,393,278,303,379,286,436,287,550,340,650,393,695,464,726,536,736,607,725,736,660,793,675,869,764,883,821,836,897,736,955,607,992]]],"D":[976,[421,986,107,981,60,950,60,950,41,879,41,121,41,121,301,264,303,721,307,251,301,264,41,121,41,121,57,36,121,-7,121,-7,407,-12,521,1,521,1,693,73,827,207,827,207,899,364,910,550,910,550,884,664,841,750,841,750,707,896,593,955,593,955,421,986,60,950,60,950,41,121,303,721,407,250,307,251,41,121,41,121,121,-7,521,1,521,1,827,207,910,550,910,550,841,750,593,955,593,955,60,950,303,721,521,275,407,250,41,121,593,955,303,721,493,713,521,275,41,121,521,1,910,550,593,955,493,713,586,321,521,275,521,1,910,550,493,713,550,683,639,407,586,321,521,1,910,550,550,683,622,607,639,407,521,1,910,550,910,550,622,607,654,507,654,507,639,407,910,550],[[107,981,60,950,41,879,41,121,57,36,121,-7,407,-12,521,1,693,73,827,207,899,364,910,550,884,664,841,750,707,896,593,955,421,986],[303,721,493,713,550,683,622,607,654,507,639,407,586,321,521,275,407,250,307,251,301,264]]],"E":[901,[821,949,764,984,136,980,136,980,75,950,57,893,57,893,56,107,78,21,78,21,136,-8,193,-14,193,-14,707,-14,793,1,793,1,827,36,842,121,842,121,824,207,791,236,791,236,707,250,321,251,321,373,636,379,679,408,679,408,696,493,679,564,679,564,636,593,321,601,336,726,779,734,821,766,821,766,838,807,837,907,837,907,821,949,136,980,136,980,57,893,78,21,78,21,193,-14,793,1,793,1,842,121,791,236,321,373,679,408,679,564,336,726,821,766,837,907,78,21,793,1,791,236,321,373,679,564,321,601,336,726,837,907,136,980,78,21,791,236,321,251,321,373,321,601,315,707,315,707,336,726,136,980,136,980,78,21,321,251,321,251,321,373,315,707,315,707,136,980,321,251],[[136,980,75,950,57,893,56,107,78,21,136,-8,193,-14,707,-14,793,1,827,36,842,121,824,207,791,236,707,250,321,251,321,373,636,379,679,408,696,493,679,564,636,593,321,601,315,707,336,726,779,734,821,766,838,807,837,907,821,949,764,984]]],"F":[916,[821,947,764,984,136,980,136,980,75,950,57,893,57,893,56,93,62,50,62,50,93,9,193,-14,193,-14,274,7,312,64,321,373,621,376,676,407,676,407,690,450,685,550,685,550,650,587,579,600,318,721,779,735,827,779,827,779,840,864,821,947,821,947,136,980,57,893,57,893,62,50,193,-14,193,-14,312,64,321,373,321,373,676,407,685,550,685,550,579,600,321,601,318,721,827,779,821,947,57,893,193,-14,321,373,321,373,685,550,321,601,318,721,821,947,57,893,57,893,321,373,321,601,321,601,318,721,57,893],[[136,980,75,950,57,893,56,93,62,50,93,9,193,-14,274,7,312,64,321,373,621,376,676,407,690,450,685,550,650,587,579,600,321,601,318,721,779,735,827,779,840,864,821,947,764,984]]],"G":[1067,[721,984,564,1002,464,993,464,993,366,964,264,910,264,910,146,793,103,721,103,721,60,607,51,507,51,507,60,393,86,307,86,307,145,193,192,136,192,136,279,59,350,18,350,18,550,-29,779,3,779,3,890,64,957,150,957,150,962,479,942,564,942,564,921,583,850,600,850,600,564,598,523,579,523,579,504,550,497,493,497,493,514,407,550,383,621,737,779,672,821,676,821,676,912,764,928,850,928,850,850,927,721,984,721,984,464,993,264,910,264,910,103,721,51,507,51,507,86,307,192,136,192,136,350,18,779,3,779,3,957,150,942,564,942,564,850,600,523,579,523,579,497,493,550,383,621,737,821,676,928,850,928,850,721,984,264,910,264,910,51,507,192,136,942,564,523,579,550,383,493,736,621,737,928,850,942,564,550,383,693,379,493,736,928,850,264,910,942,564,693,379,701,364,379,669,493,736,264,910,779,3,942,564,701,364,315,550,379,669,264,910,779,3,701,364,693,255,318,436,315,550,264,910,192,136,779,3,693,255,318,436,264,910,192,136,192,136,693,255,564,236,379,324,318,436,192,136,192,136,564,236,493,246,493,246,379,324,192,136],[[464,993,366,964,264,910,146,793,103,721,60,607,51,507,60,393,86,307,145,193,192,136,279,59,350,18,550,-29,779,3,890,64,957,150,962,479,942,564,921,583,850,600,564,598,523,579,504,550,497,493,514,407,550,383,693,379,701,364,693,255,564,236,493,246,379,324,318,436,315,550,379,669,493,736,621,737,779,672,821,676,912,764,928,850,850,927,721,984,564,1002]]],"H":[969,[282,950,221,983,107,979,107,979,60,950,42,879,42,879,41,107,63,21,63,21,121,-8,179,-11,179,-11,250,1,279,24,279,24,299,79,307,373,628,364,629,93,642,36,642,36,707,-7,793,-9,793,-9,848,7,881,50,881,50,888,121,887,864,887,864,869,950,821,980,821,980,764,986,707,983,707,983,647,950,629,893,301,607,299,893,282,950,282,950,107,979,42,879,42,879,63,21,179,-11,179,-11,279,24,307,373,628,364,642,36,793,-9,793,-9,881,50,887,864,887,864,821,980,707,983,707,983,629,893,621,601,301,607,282,950,42,879,42,879,179,-11,307,373,628,364,793,-9,887,864,887,864,707,983,621,601,301,607,42,879,307,373,607,374,628,364,887,864,321,600,301,607,307,373,607,374,887,864,621,601,621,601,321,600,307,373,307,373,607,374,621,601],[[107,979,60,950,42,879,41,107,63,21,121,-8,179,-11,250,1,279,24,299,79,307,373,607,374,628,364,629,93,642,36,707,-7,793,-9,848,7,881,50,888,121,887,864,869,950,821,980,764,986,707,983,647,950,629,893,621,601,321,600,301,607,299,893,282,950,221,983]]],"I":[381,[264,967,221,983,107,979,107,979,60,950,43,893,43,893,43,79,81,7,81,7,179,-14,260,7,260,7,297,64,299,893,299,893,264,967,107,979,107,979,43,893,81,7,81,7,260,7,299,893,299,893,107,979,81,7],[[107,979,60,950,43,893,43,79,81,7,179,-14,260,7,297,64,299,893,264,967,221,983]]],"J":[799,[679,955,636,980,536,982,536,982,479,959,446,907,293,245,207,313,150,323,150,323,93,294,29,207,29,207,27,150,64,95,64,95,136,32,221,-11,221,-11,336,-29,479,1,479,1,621,112,684,221,684,221,703,350,697,921,697,921,679,955,536,982,536,982,446,907,441,336,293,245,150,323,29,207,29,207,64,95,221,-11,221,-11,479,1,684,221,684,221,697,921,536,982,336,237,293,245,29,207,29,207,221,-11,684,221,684,221,536,982,441,336,336,237,29,207,684,221,684,221,441,336,421,280,390,250,336,237,684,221,684,221,421,280,390,250],[[536,982,479,959,446,907,441,336,421,280,390,250,336,237,293,245,207,313,150,323,93,294,29,207,27,150,64,95,136,32,221,-11,336,-29,479,1,621,112,684,221,703,350,697,921,679,955,636,980]]],"K":[893,[721,984,693,998,636,995,636,995,564,940,321,667,321,667,314,907,299,950,299,950,250,981,193,986,193,986,136,983,77,950,77,950,57,864,58,93,58,93,71,36,107,2,107,2,207,-13,295,21,295,21,314,64,321,309,321,309,636,-23,679,-27,679,-27,736,4,813,93,813,93,813,136,788,179,492,479,784,793,812,850,812,850,798,907,721,984,721,984,636,995,321,667,321,667,299,950,193,986,193,986,77,950,58,93,58,93,107,2,295,21,321,309,679,-27,813,93,813,93,788,179,492,479,492,479,812,850,721,984,321,667,193,986,58,93,58,93,295,21,321,309,321,309,813,93,492,479,492,479,721,984,321,667,321,667,58,93,321,309,321,309,492,479,321,667],[[636,995,564,940,321,667,314,907,299,950,250,981,193,986,136,983,77,950,57,864,58,93,71,36,107,2,207,-13,295,21,314,64,321,309,636,-23,679,-27,736,4,813,93,813,136,788,179,492,479,784,793,812,850,798,907,721,984,693,998]]],"L":[853,[307,956,264,981,150,983,150,983,91,950,73,893,73,893,71,121,86,36,86,36,121,2,193,-14,193,-14,679,-14,750,1,750,1,780,36,790,107,790,107,781,164,750,199,332,221,326,921,307,956,307,956,150,983,73,893,73,893,86,36,193,-14,193,-14,750,1,790,107,790,107,750,199,332,221,332,221,307,956,73,893,193,-14,790,107,332,221,332,221,73,893,193,-14],[[150,983,91,950,73,893,71,121,86,36,121,2,193,-14,679,-14,750,1,780,36,790,107,781,164,750,199,332,221,326,921,307,956,264,981]]],"M":[1196,[264,965,193,984,107,979,107,979,60,950,42,879,42,879,41,107,64,21,64,21,121,-8,193,-10,193,-10,250,2,286,36,286,36,299,93,307,515,307,515,493,266,579,241,579,241,621,245,664,273,850,514,862,50,893,9,893,9,936,-8,1036,-7,1036,-7,1093,24,1112,64,1112,64,1115,136,1114,879,1114,879,1093,953,1036,983,1036,983,936,984,893,968,579,573,264,965,107,979,107,979,42,879,64,21,64,21,193,-10,286,36,307,515,579,241,664,273,850,514,893,9,1036,-7,1036,-7,1112,64,1114,879,1114,879,1036,983,893,968,107,979,64,21,286,36,307,515,664,273,850,514,850,514,1036,-7,1114,879,1114,879,893,968,579,573,107,979,286,36,307,515,850,514,1114,879,579,573,579,573,107,979,307,515,307,515,850,514,579,573],[[107,979,60,950,42,879,41,107,64,21,121,-8,193,-10,250,2,286,36,299,93,307,515,493,266,579,241,621,245,664,273,850,514,862,50,893,9,936,-8,1036,-7,1093,24,1112,64,1115,136,1114,879,1093,953,1036,983,936,984,893,968,579,573,264,965,193,984]]],"N":[997,[279,954,221,983,121,983,121,983,60,950,42,893,42,893,41,107,64,21,64,21,121,-8,179,-13,179,-13,250,2,286,36,286,36,299,93,307,504,307,504,679,16,779,-14,779,-14,879,9,909,50,909,50,916,121,916,850,916,850,897,950,836,983,836,983,736,983,693,965,693,965,662,921,650,459,650,459,279,954,121,983,121,983,42,893,64,21,64,21,179,-13,286,36,307,504,779,-14,909,50,909,50,916,850,836,983,836,983,693,965,650,459,121,983,64,21,286,36,909,50,836,983,650,459,121,983,286,36,307,504,307,504,909,50,650,459,650,459,121,983,307,504],[[121,983,60,950,42,893,41,107,64,21,121,-8,179,-13,250,2,286,36,299,93,307,504,679,16,779,-14,879,9,909,50,916,121,916,850,897,950,836,983,736,983,693,965,662,921,650,459,279,954,221,983]]],"O":[1070,[550,997,450,994,350,969,350,969,264,927,131,807,131,807,57,679,20,479,20,479,284,521,304,593,288,421,284,521,20,479,20,479,32,364,61,279,61,279,169,121,236,64,236,64,338,7,536,-27,536,-27,721,16,867,121,867,121,969,279,999,379,999,379,1010,493,969,693,969,693,863,850,793,912,793,912,679,969,550,997,550,997,350,969,131,807,131,807,20,479,304,593,317,350,288,421,20,479,20,479,61,279,236,64,236,64,536,-27,867,121,867,121,999,379,969,693,969,693,793,912,550,997,550,997,131,807,304,593,407,262,317,350,20,479,550,997,304,593,352,664,407,262,20,479,236,64,550,997,352,664,436,721,507,232,407,262,236,64,550,997,436,721,521,735,579,244,507,232,236,64,969,693,550,997,521,735,650,276,579,244,236,64,969,693,521,735,621,710,650,276,236,64,867,121,969,693,621,710,701,636,714,350,650,276,867,121,969,693,701,636,741,550,742,421,714,350,867,121,867,121,969,693,741,550,741,550,742,421,867,121],[[450,994,350,969,264,927,131,807,57,679,20,479,32,364,61,279,169,121,236,64,338,7,536,-27,721,16,867,121,969,279,999,379,1010,493,969,693,863,850,793,912,679,969,550,997],[436,721,521,735,621,710,701,636,741,550,742,421,714,350,650,276,579,244,507,232,407,262,317,350,288,421,284,521,304,593,352,664]]],"P":[890,[479,985,121,981,71,950,71,950,52,879,52,93,52,93,64,36,93,5,93,5,221,-9,264,3,264,3,298,36,321,257,321,257,507,259,579,277,579,277,679,330,750,395,750,395,813,507,827,650,827,650,812,736,770,821,770,821,636,941,479,985,71,950,52,93,315,721,321,517,315,721,52,93,52,93,93,5,264,3,321,257,579,277,750,395,750,395,827,650,770,821,770,821,479,985,71,950,71,950,315,721,464,726,493,519,321,517,52,93,52,93,264,3,321,257,321,257,750,395,770,821,770,821,71,950,464,726,556,564,493,519,52,93,770,821,464,726,521,709,556,564,52,93,321,257,770,821,521,709,567,650,556,564,321,257,770,821,770,821,567,650,556,564],[[121,981,71,950,52,879,52,93,64,36,93,5,221,-9,264,3,298,36,321,257,507,259,579,277,679,330,750,395,813,507,827,650,812,736,770,821,636,941,479,985],[315,721,464,726,521,709,567,650,556,564,493,519,321,517]]],"Q":[1157,[564,995,450,994,321,957,321,957,221,896,131,807,131,807,63,693,31,593,31,593,20,479,284,521,288,421,284,521,20,479,20,479,32,364,91,221,91,221,169,121,236,63,236,63,393,-11,521,-29,521,-29,593,-22,679,1,793,61,950,-23,1007,-12,1007,-12,1054,36,1097,136,1097,136,1068,193,969,264,969,264,1010,493,996,607,996,607,939,750,863,850,863,850,721,952,564,995,564,995,321,957,131,807,131,807,31,593,284,521,328,336,288,421,20,479,20,479,91,221,236,63,236,63,521,-29,679,1,793,61,1007,-12,1097,136,969,264,996,607,863,850,863,850,564,995,131,807,131,807,284,521,303,593,407,262,328,336,20,479,20,479,236,63,679,1,793,61,1097,136,969,264,131,807,303,593,350,665,407,262,20,479,679,1,679,1,793,61,969,264,131,807,350,665,435,721,507,232,407,262,679,1,679,1,969,264,863,850,863,850,131,807,435,721,579,244,507,232,679,1,863,850,435,721,521,735,650,276,579,244,679,1,863,850,521,735,621,710,714,350,650,276,679,1,863,850,621,710,701,636,742,421,714,350,679,1,863,850,701,636,741,550,742,421,679,1,863,850,863,850,741,550,742,421],[[450,994,321,957,221,896,131,807,63,693,31,593,20,479,32,364,91,221,169,121,236,63,393,-11,521,-29,593,-22,679,1,793,61,950,-23,1007,-12,1054,36,1097,136,1068,193,969,264,1010,493,996,607,939,750,863,850,721,952,564,995],[435,721,521,735,621,710,701,636,741,550,742,421,714,350,650,276,579,244,507,232,407,262,328,336,288,421,284,521,303,593,350,665]]],"R":[903,[464,986,121,981,71,950,71,950,52,879,50,136,50,136,64,36,93,5,93,5,136,-8,264,3,264,3,298,36,309,79,436,257,637,7,679,-16,679,-16,750,3,811,50,811,50,845,107,827,179,712,336,784,436,826,550,826,550,823,693,780,807,780,807,707,893,579,967,579,967,464,986,71,950,71,950,50,136,315,721,321,517,315,721,50,136,50,136,93,5,264,3,264,3,309,79,312,250,436,257,679,-16,811,50,811,50,827,179,712,336,712,336,826,550,780,807,780,807,579,967,71,950,71,950,315,721,464,726,493,519,321,517,50,136,50,136,264,3,312,250,436,257,811,50,712,336,780,807,71,950,464,726,556,564,493,519,50,136,312,250,436,257,712,336,780,807,464,726,521,709,556,564,50,136,312,250,312,250,712,336,780,807,780,807,521,709,567,650,556,564,312,250,780,807,780,807,567,650,556,564],[[121,981,71,950,52,879,50,136,64,36,93,5,136,-8,264,3,298,36,309,79,312,250,436,257,637,7,679,-16,750,3,811,50,845,107,827,179,712,336,784,436,826,550,823,693,780,807,707,893,579,967,464,986],[315,721,464,726,521,709,567,650,556,564,493,519,321,517]]],"S":[814,[536,984,436,1000,293,995,293,995,193,958,88,864,88,864,46,764,47,607,47,607,87,521,150,459,150,459,264,404,450,352,321,235,206,336,150,347,150,347,60,293,19,207,19,207,74,107,179,21,179,21,307,-26,450,-25,450,-25,579,17,697,121,697,121,743,221,751,364,751,364,726,450,658,536,658,536,564,584,350,634,407,755,536,690,579,686,579,686,670,764,697,850,697,850,636,928,536,984,536,984,293,995,88,864,88,864,47,607,150,459,321,235,150,347,19,207,19,207,179,21,450,-25,450,-25,697,121,751,364,751,364,658,536,350,634,407,755,579,686,697,850,697,850,536,984,88,864,88,864,150,459,450,352,364,219,321,235,19,207,350,755,407,755,697,850,88,864,450,352,486,321,364,219,19,207,450,-25,350,755,697,850,88,864,450,230,364,219,450,-25,303,721,350,755,88,864,484,264,450,230,450,-25,300,679,303,721,88,864,484,264,450,-25,751,364,350,634,300,679,88,864,486,321,484,264,751,364,350,634,88,864,486,321,486,321,751,364,350,634],[[293,995,193,958,88,864,46,764,47,607,87,521,150,459,264,404,450,352,486,321,484,264,450,230,364,219,321,235,206,336,150,347,60,293,19,207,74,107,179,21,307,-26,450,-25,579,17,697,121,743,221,751,364,726,450,658,536,564,584,350,634,300,679,303,721,350,755,407,755,536,690,579,686,670,764,697,850,636,928,536,984,436,1000]]],"T":[954,[850,982,793,988,64,982,64,982,34,950,22,879,22,879,29,821,50,788,50,788,121,770,326,764,326,764,329,107,341,36,341,36,368,7,421,-11,421,-11,536,1,572,36,572,36,584,79,588,764,588,764,821,770,864,788,864,788,885,821,892,879,892,879,879,950,850,982,850,982,64,982,22,879,22,879,50,788,326,764,326,764,341,36,421,-11,421,-11,572,36,588,764,588,764,864,788,892,879,892,879,850,982,22,879,326,764,421,-11,588,764,588,764,892,879,22,879,22,879,326,764,588,764],[[64,982,34,950,22,879,29,821,50,788,121,770,326,764,329,107,341,36,368,7,421,-11,536,1,572,36,584,79,588,764,821,770,864,788,885,821,892,879,879,950,850,982,793,988]]],"U":[1004,[279,954,236,983,107,983,107,983,60,950,43,907,43,907,41,464,62,307,62,307,117,179,221,57,221,57,364,-14,536,-25,536,-25,679,18,815,136,815,136,899,293,925,464,925,464,925,850,913,936,913,936,850,985,793,988,793,988,707,972,673,936,302,450,297,921,279,954,279,954,107,983,43,907,43,907,62,307,221,57,221,57,536,-25,815,136,815,136,925,464,913,936,913,936,793,988,673,936,302,450,279,954,43,907,815,136,913,936,673,936,316,364,302,450,43,907,815,136,673,936,653,379,316,364,43,907,221,57,815,136,653,379,622,307,379,269,316,364,221,57,815,136,622,307,579,260,421,243,379,269,221,57,221,57,815,136,579,260,479,236,421,243,221,57,221,57,579,260,479,236],[[107,983,60,950,43,907,41,464,62,307,117,179,221,57,364,-14,536,-25,679,18,815,136,899,293,925,464,925,850,913,936,850,985,793,988,707,972,673,936,653,379,622,307,579,260,479,236,421,243,379,269,316,364,302,450,297,921,279,954,236,983]]],"V":[1080,[283,936,250,982,193,996,193,996,93,957,50,916,50,916,40,864,60,793,60,793,401,50,479,-6,479,-6,593,5,655,79,655,79,967,764,1000,850,1000,850,999,907,950,954,950,954,850,996,807,989,807,989,775,964,521,365,521,365,283,936,193,996,193,996,50,916,60,793,60,793,479,-6,655,79,655,79,1000,850,950,954,950,954,807,989,521,365,521,365,193,996,60,793,655,79,950,954,521,365,521,365,60,793,655,79],[[193,996,93,957,50,916,40,864,60,793,401,50,479,-6,593,5,655,79,967,764,1000,850,999,907,950,954,850,996,807,989,775,964,521,365,283,936,250,982]]],"W":[1393,[1293,955,1236,983,1150,996,1150,996,1102,964,1073,907,921,472,798,907,750,970,750,970,636,983,564,931,419,493,250,964,193,992,193,992,150,987,36,930,36,930,23,893,31,821,31,821,291,79,336,13,336,13,379,-7,450,-8,450,-8,527,50,679,513,679,513,828,50,869,7,869,7,921,-10,979,-6,979,-6,1036,29,1328,864,1328,864,1324,921,1293,955,1293,955,1150,996,1073,907,921,472,750,970,564,931,419,493,193,992,36,930,36,930,31,821,336,13,336,13,450,-8,679,513,679,513,869,7,979,-6,979,-6,1328,864,1293,955,1293,955,1073,907,921,472,419,493,36,930,336,13,979,-6,1293,955,921,472,436,485,419,493,336,13,679,513,979,-6,921,472,564,931,436,485,336,13,679,513,921,472,564,931,564,931,336,13,679,513],[[1150,996,1102,964,1073,907,921,472,798,907,750,970,636,983,564,931,436,485,419,493,250,964,193,992,150,987,36,930,23,893,31,821,291,79,336,13,379,-7,450,-8,527,50,679,513,828,50,869,7,921,-10,979,-6,1036,29,1328,864,1324,921,1293,955,1236,983]]],"X":[1024,[215,979,193,996,136,999,136,999,36,918,15,879,15,879,18,836,63,764,310,479,36,174,14,121,14,121,31,64,107,-8,107,-8,179,-25,228,7,493,290,779,-10,821,-28,821,-28,893,3,954,64,954,64,969,136,923,207,673,493,955,807,972,864,972,864,950,916,850,999,850,999,793,996,493,684,493,684,215,979,136,999,136,999,15,879,63,764,310,479,14,121,107,-8,107,-8,228,7,493,290,493,290,821,-28,954,64,954,64,923,207,673,493,673,493,972,864,850,999,493,684,136,999,63,764,310,479,107,-8,493,290,493,290,954,64,673,493,673,493,850,999,493,684,493,684,63,764,312,493,312,493,310,479,493,290,493,290,673,493,493,684,493,684,312,493,493,290],[[136,999,36,918,15,879,18,836,63,764,312,493,310,479,36,174,14,121,31,64,107,-8,179,-25,228,7,493,290,779,-10,821,-28,893,3,954,64,969,136,923,207,673,493,955,807,972,864,950,916,850,999,793,996,493,684,215,979,193,996]]],"Y":[951,[236,964,193,999,136,995,136,995,30,921,9,879,9,879,15,836,324,364,324,364,327,93,344,21,344,21,407,-12,520,-7,520,-7,567,21,583,64,587,364,881,807,899,893,899,893,864,941,807,982,807,982,750,1000,707,990,707,990,645,921,450,630,450,630,236,964,136,995,136,995,9,879,324,364,324,364,344,21,520,-7,520,-7,583,64,587,364,587,364,899,893,807,982,807,982,707,990,450,630,450,630,136,995,324,364,324,364,520,-7,587,364,587,364,807,982,450,630,450,630,324,364,587,364],[[136,995,30,921,9,879,15,836,324,364,327,93,344,21,407,-12,520,-7,567,21,583,64,587,364,881,807,899,893,864,941,807,982,750,1000,707,990,645,921,450,630,236,964,193,999]]],"Z":[894,[750,970,693,987,93,983,93,983,41,950,20,864,20,864,29,793,64,746,64,746,121,732,429,721,429,721,29,164,28,79,28,79,59,21,107,-9,107,-9,150,-14,736,-14,736,-14,793,1,827,50,827,50,833,107,826,179,826,179,793,225,408,250,408,250,799,793,815,850,815,850,798,921,750,970,750,970,93,983,20,864,20,864,64,746,429,721,429,721,28,79,107,-9,107,-9,736,-14,827,50,827,50,826,179,408,250,408,250,815,850,750,970,750,970,20,864,429,721,107,-9,827,50,408,250,408,250,750,970,429,721,429,721,107,-9,408,250],[[93,983,41,950,20,864,29,793,64,746,121,732,429,721,29,164,28,79,59,21,107,-9,150,-14,736,-14,793,1,827,50,833,107,826,179,793,225,408,250,799,793,815,850,798,921,750,970,693,987]]]};
// anyagok árnyalata: minden fehér, csak a mélyedések és burkolatok kicsit szürkébbek, hogy a formák olvashatók legyenek
// roof = cserepes, bármilyen lapos is a lejtése; flat = vízszintes lapostető. A sablon mondja meg, nem a felület szöge
const ROLE={wall:0,trim:1,frame:2,glass:3,roof:4,metal:5,door:6,base:7,sign:8,text:9,acc:10,flat:11,textD:12,lit:13,leaf:14,unit:15};
const SH={lit:255,leaf:235,unit:245,text:255,textD:240,acc:250,wall:250,trim:255,frame:240,glass:168,roof:226,flat:226,metal:205,door:214,base:222,sign:236};
let RM=99,SG=[],NB=null,P0=null; // hely a homlokzat előtt, valódi cégtáblák, szomszédok, alaprajz
class B{constructor(L){this.L=L;this.lod=L>0;this.M=null;this.sh=255;this.ox=this.oy=this.oz=0;this.nv=this.ni=0;this.P=new Float32Array(6e4);this.N=new Int8Array(8e4);this.S=new Uint8Array(2e4);this.R=new Uint8Array(4e4);this.ID=new Uint8Array(2e4);this.ro=8;this.ho=0;this.hj=0;this.hh=9;this.I=new Uint32Array(4e4);}
 m(n){this.sh=SH[n];this.ro=ROLE[n]*16+8;if(n==='glass')this.wj=this.pane();return this;}
 // az ablak egyedi száma (este ez dönti el, ég-e a lámpa): csak a házból és az ablak helyéből adódik, ezért minden részletességnél ugyanaz
 pane(){const o=this.M?this.M.o:[0,0,0];let h=SEED|0;for(const q of o)h=Math.imul(h^Math.round(q*20),2654435761)^h>>>15;return (Math.imul(h^h>>>13,1540483477)>>>13)%255+1;}
 grow(){const g=(a,n)=>{const r=new a.constructor(n);r.set(a);return r;};if((this.nv+4)*3>this.P.length){const n=this.S.length*2;this.P=g(this.P,n*3);this.N=g(this.N,n*4);this.S=g(this.S,n);this.R=g(this.R,n*2);this.ID=g(this.ID,n);}if(this.ni+6>this.I.length)this.I=g(this.I,this.I.length*2);}
 v(q){const M=this.M,P=this.P,k=this.nv++*3,U=this.uv;if(U){this.S[this.nv-1]=(q[0]-U[0])/U[2]*255;this.ID[this.nv-1]=(q[1]-U[1])/U[3]*255;}if(M){P[k]=M.o[0]+M.d[0]*q[0]+M.n[0]*q[2]+this.ox;P[k+1]=M.o[1]+q[1]+this.oy;P[k+2]=M.o[2]+M.d[1]*q[0]+M.n[1]*q[2]+this.oz;}else{P[k]=q[0]+this.ox;P[k+1]=q[1]+this.oy;P[k+2]=q[2]+this.oz;}}
 nor(k,n,a,b,c){const P=this.P;a*=3;b*=3;c*=3;const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.sqrt(x*x+y*y+z*z);if(!(l>1e-7))return false;const N=this.N;for(let i=0;i<n;i++){const j=(k+i)*4;N[j]=Math.round(x/l*127);N[j+1]=Math.round(y/l*127);N[j+2]=Math.round(z/l*127);if(this.ro===56){if(!this.uv)this.S[k+i]=this.ID[k+i]=128;}else this.S[k+i]=this.ro===8?this.sh*(.88+.12*Math.max(0,Math.min(1,(P[(k+i)*3+1]-this.oy)/this.hh))):this.sh;this.R[(k+i)*2]=this.ro;if(this.ro===56)this.R[(k+i)*2+1]=this.wj;}return true;}
 tri(a,b,c){this.grow();const k=this.nv;this.v(a);this.v(b);this.v(c);if(!this.nor(k,3,k,k+1,k+2)){this.nv=k;return;}const I=this.I;I[this.ni++]=k;I[this.ni++]=k+1;I[this.ni++]=k+2;}
 quad(a,b,c,d){this.grow();const k=this.nv;this.v(a);this.v(b);this.v(c);this.v(d);if(!this.nor(k,4,k,k+1,k+2)&&!this.nor(k,4,k,k+2,k+3)){this.nv=k;return;}const I=this.I;I[this.ni++]=k;I[this.ni++]=k+1;I[this.ni++]=k+2;I[this.ni++]=k;I[this.ni++]=k+2;I[this.ni++]=k+3;}
 b(x0,y0,z0,x1,y1,z1,b=.03){const w=x1-x0,h=y1-y0,t=z1-z0,mn=Math.min(w,h,t),mx=Math.max(w,h,t),md=w+h+t-mn-mx;if(this.L>1&&(mx<.9||md<.3&&mn<.16))return;if(this.L===1&&(mx<.16||md<.055))return;
  if(this.lod||mn<.1)b=0;else b=Math.min(b,mn*.35);const bk=!(this.M&&z0>=-.001&&z0<=.001);
  if(b<.012){const a=[x0,y0,z1],c=[x1,y0,z1],d=[x1,y1,z1],e=[x0,y1,z1],f=[x0,y0,z0],i=[x1,y0,z0],j=[x1,y1,z0],k=[x0,y1,z0];this.quad(a,c,d,e);if(bk&&this.L<2)this.quad(i,f,k,j);this.quad(c,i,j,d);this.quad(f,a,e,k);this.quad(e,d,j,k);if(this.L<2||h<.5)this.quad(f,i,c,a);return;}
  const X=[x0,x1],Y=[y0,y1],Z=[z0,z1],V=(i,j,l,ax)=>[X[i]+(ax===0?0:i?-b:b),Y[j]+(ax===1?0:j?-b:b),Z[l]+(ax===2?0:l?-b:b)];
  this.quad(V(0,0,1,2),V(1,0,1,2),V(1,1,1,2),V(0,1,1,2));if(bk)this.quad(V(1,0,0,2),V(0,0,0,2),V(0,1,0,2),V(1,1,0,2));
  this.quad(V(1,0,1,0),V(1,0,0,0),V(1,1,0,0),V(1,1,1,0));this.quad(V(0,0,0,0),V(0,0,1,0),V(0,1,1,0),V(0,1,0,0));
  this.quad(V(0,1,1,1),V(1,1,1,1),V(1,1,0,1),V(0,1,0,1));this.quad(V(0,0,0,1),V(1,0,0,1),V(1,0,1,1),V(0,0,1,1));
  this.quad(V(0,1,1,2),V(1,1,1,2),V(1,1,1,1),V(0,1,1,1));this.quad(V(0,0,1,1),V(1,0,1,1),V(1,0,1,2),V(0,0,1,2));
  this.quad(V(1,0,1,2),V(1,0,1,0),V(1,1,1,0),V(1,1,1,2));this.quad(V(0,0,1,0),V(0,0,1,2),V(0,1,1,2),V(0,1,1,0));
  this.quad(V(1,1,1,0),V(1,1,0,0),V(1,1,0,1),V(1,1,1,1));this.quad(V(0,1,0,0),V(0,1,1,0),V(0,1,1,1),V(0,1,0,1));
  this.tri(V(1,1,1,2),V(1,1,1,0),V(1,1,1,1));this.tri(V(0,1,1,0),V(0,1,1,2),V(0,1,1,1));
  // körben látható test (híd): a házaknál rejtve maradó hátsó és alsó letörések is, kifelé fordítva
  if(this.all){const m=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],out=q=>{const [a,c,d]=q,u=[0,1,2].map(i=>c[i]-a[i]),v=[0,1,2].map(i=>d[i]-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(n.reduce((t,e,i)=>t+e*(a[i]-m[i]),0)<0)q.reverse();q.length>3?this.quad(...q):this.tri(...q);};
    for(const j of [0,1])out([V(0,j,0,1),V(1,j,0,1),V(1,j,0,2),V(0,j,0,2)]);for(const i of [0,1]){out([V(i,0,0,0),V(i,1,0,0),V(i,1,0,2),V(i,0,0,2)]);out([V(i,0,0,0),V(i,0,1,0),V(i,0,1,1),V(i,0,0,1)]);
      for(const [j,l] of [[0,0],[0,1],[1,0]])out([V(i,j,l,0),V(i,j,l,1),V(i,j,l,2)]);}}}
 static path(w,y0,y1,kind,n=6){const a=w/2,o=[[-a,y0]];for(let i=0;i<=n;i++){const t=Math.PI*(1-i/n);o.push([Math.cos(t)*a,y1-a+Math.sin(t)*a]);}o.push([a,y0]);return o;}
 // az ablak felülete: minden csúcs tudja, hol van az ablakon belül (0–1)
 face(pts,z,k,holes=[]){if(this.ro!==56)return this.fill(pts,z,k,holes);const x=pts.map(q=>q[0]),y=pts.map(q=>q[1]),x0=Math.min(...x),y0=Math.min(...y);this.uv=[x0,y0,Math.max(...x)-x0||1,Math.max(...y)-y0||1];this.fill(pts,z,k,holes);this.uv=null;}
 fill(pts,z,k,holes){if(!holes.length&&pts.length===4){const [a,b,c,d]=pts,w=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0,q=p=>[p[0],p[1],z];return w?this.quad(q(a),q(b),q(c),q(d)):this.quad(q(a),q(d),q(c),q(b));}
  const U=THREE.ShapeUtils,V=pts.map(q=>new THREE.Vector2(...q)),H=holes.map(h=>h.map(q=>new THREE.Vector2(...q))),all=[...V,...H.flat()];for(const t of U.triangulateShape(V,H)){let [a,b,c]=t.map(i=>all[i]);if((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)<0)[b,c]=[c,b];this.tri([a.x,a.y,z],[b.x,b.y,z],[c.x,c.y,z]);}}
 ring(I,O,z0,z1,col,b=.035){if(this.L>1)return;const n=I.length,mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],P=(q,z)=>[q[0],q[1],z];if(this.lod||b<.016)b=0;
  for(let i=0;i<n-1;i++){if(!b){this.quad(P(O[i],z1),P(I[i],z1),P(I[i+1],z1),P(O[i+1],z1));}else{const t=b/(Math.hypot(O[i][0]-I[i][0],O[i][1]-I[i][1])||1),a=mix(I[i],O[i],t),A=mix(O[i],I[i],t),c=mix(I[i+1],O[i+1],t),C=mix(O[i+1],I[i+1],t);
    this.quad(P(A,z1),P(a,z1),P(c,z1),P(C,z1));this.quad(P(O[i],z1-b),P(A,z1),P(C,z1),P(O[i+1],z1-b));this.quad(P(a,z1),P(I[i],z1-b),P(I[i+1],z1-b),P(c,z1));}
   this.quad(P(O[i],z0),P(O[i],z1-b),P(O[i+1],z1-b),P(O[i+1],z0));this.quad(P(I[i],z1-b),P(I[i],z0),P(I[i+1],z0),P(I[i+1],z1-b));}}}
const G=B,K={beam(g,a,b,r,col,ry=r){if(g.L>1&&Math.max(r,ry)<.07||g.L===1&&Math.max(r,ry)<.02)return;const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,u=d.map(v=>v/l);let s=[-u[2],0,u[0]];const m=Math.hypot(...s);s=m<1e-5?[1,0,0]:s.map(v=>v/m);const t=[s[1]*u[2]-s[2]*u[1],s[2]*u[0]-s[0]*u[2],s[0]*u[1]-s[1]*u[0]],P=(q,i,j)=>[0,1,2].map(x=>q[x]+s[x]*i*r+t[x]*j*ry);
 const c=[[-1,-1],[1,-1],[1,1],[-1,1]],A=c.map(q=>P(a,...q)),Z=c.map(q=>P(b,...q)),w=t[0]*(s[1]*u[2]-s[2]*u[1])+t[1]*(s[2]*u[0]-s[0]*u[2])+t[2]*(s[0]*u[1]-s[1]*u[0])>0;for(let i=0;i<4;i++){const j=(i+1)%4;w?g.quad(A[i],A[j],Z[j],Z[i]):g.quad(A[j],A[i],Z[i],Z[j]);}if(g.L<1){w?g.quad(A[3],A[2],A[1],A[0]):g.quad(A[0],A[1],A[2],A[3]);w?g.quad(Z[0],Z[1],Z[2],Z[3]):g.quad(Z[3],Z[2],Z[1],Z[0]);}}};
const frame=(p,i,y=0)=>{const a=p[i],e=p[(i+1)%p.length],L=Math.hypot(e[0]-a[0],e[1]-a[1]),dx=(e[0]-a[0])/L,dz=(e[1]-a[1])/L;return {o:[e[0],y,e[1]],d:[-dx,-dz],n:[dz,-dx],s:1,L};};
const shift=(F,x,y,z=0)=>({...F,o:[F.o[0]+F.d[0]*x+F.n[0]*z,F.o[1]+y,F.o[2]+F.d[1]*x+F.n[1]*z]});
const area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2;
// az alaprajz eltolása kifelé (d>0) vagy befelé
const off=(p,d)=>{const N=p.length;return p.map((q,i)=>{const ln=j=>{const f=frame(p,(j+N)%N),a=p[(j+N)%N];return [a[0]+f.n[0]*d,a[1]+f.n[1]*d,-f.d[0],-f.d[1]];},A=ln(i-1),C=ln(i),D=A[2]*C[3]-A[3]*C[2];if(Math.abs(D)<.03)return [C[0],C[1]];const t=((C[0]-A[0])*C[3]-(C[1]-A[1])*C[2])/D;let X=A[0]+A[2]*t-q[0],Z=A[1]+A[3]*t-q[1];const l=Math.hypot(X,Z),mx=Math.abs(d)*4;if(l>mx){X*=mx/l;Z*=mx/l;}return [q[0]+X,q[1]+Z];});};
/* körbefutó sáv gérvágott sarkokkal: lábazat, övpárkány, attika. cut: {falindex:[[x0,x1],…]} a kapuk helye */
function band(g,p,di,do_,y0,y1,o={}){if(g.L>1&&do_<=.2&&y1-y0<.45)return;const c=g.lod?0:o.c??.035,O=off(p,do_),Oc=off(p,do_-c),I=off(p,di),N=p.length;g.M=null;p.forEach((_,i)=>{const j=(i+1)%N,F=frame(p,i),L=F.L,cu=((o.cut||{})[i]||[]).slice().sort((a,b)=>a[0]-b[0]),S=[];let t=0;for(const [a,b] of cu){if(a>t)S.push([t,a]);t=b;}if(t<L)S.push([t,L]);
  for(const [s0,s1] of S){const pt=(Q,s)=>{if(s<=0)return Q[j];if(s>=L)return Q[i];const e=Q===O?do_:Q===Oc?do_-c:di;return [F.o[0]+F.d[0]*s+F.n[0]*e,F.o[2]+F.d[1]*s+F.n[1]*e];},V=(Q,s,y)=>{const q=pt(Q,s);return [q[0],y,q[1]];};
   g.quad(V(O,s0,y0+c),V(O,s1,y0+c),V(O,s1,y1-c),V(O,s0,y1-c));g.quad(V(O,s0,y1-c),V(O,s1,y1-c),V(Oc,s1,y1),V(Oc,s0,y1));g.quad(V(Oc,s0,y1),V(Oc,s1,y1),V(I,s1,y1),V(I,s0,y1));g.quad(V(Oc,s0,y0),V(Oc,s1,y0),V(O,s1,y0+c),V(O,s0,y0+c));g.quad(V(I,s0,y0),V(I,s1,y0),V(Oc,s1,y0),V(Oc,s0,y0));if(di<0)g.quad(V(I,s1,y0),V(I,s0,y0),V(I,s0,y1),V(I,s1,y1));
   if(s0>0)g.quad(V(I,s0,y0),V(O,s0,y0),V(O,s0,y1),V(I,s0,y1));if(s1<L)g.quad(V(O,s1,y0),V(I,s1,y0),V(I,s1,y1),V(O,s1,y1));}});}
function cap(g,p,y,yf){g.M=null;for(const t of THREE.ShapeUtils.triangulateShape(p.map(q=>new THREE.Vector2(q[0],q[1])),[])){let [a,b,d]=t.map(i=>[p[i][0],yf?yf(p[i]):y,p[i][1]]);if((b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2])<0)[b,d]=[d,b];g.tri(a,b,d);}}
function flatRoof(g,p,y,h=.6){g.m('lit');band(g,p,-.28,.14,y-.12,y+h,{c:.04});g.m('flat');cap(g,off(p,-.2),y+.05);}
/* ---- nyílások. op: {x,w,y0,y1,k,...} valódi mélyedéssel ---- */
const R=(x,w,y0,y1)=>[[x-w/2,y0],[x-w/2,y1],[x+w/2,y1],[x+w/2,y0]];
const shape=o=>o.k==='cir'?[...Array(20)].map((_,i)=>{const t=-i/20*6.2832,r=o.w/2;return [o.x+Math.cos(t)*r,(o.y0+o.y1)/2+Math.sin(t)*r];}):o.arch?G.path(o.w,o.y0,o.y1,'arch',8).map(q=>[q[0]+o.x,q[1]]):R(o.x,o.w,o.y0,o.y1);
const grow=(o,t,b)=>o.k==='cir'?shape({...o,w:o.w+2*t}):shape({...o,w:o.w+2*t,y0:o.y0-b,y1:o.y1+t});
function closed(g,I,O,z0,z1,c){const q=a=>[...a,a[0]];g.ring(q(I),q(O),z0,z1,WH,c);}
const KIND={
 win(g,o,d){const n=o.n||2,f=.07;sash(g,o,d,n,o.tr);},
 fix(g,o,d){sash(g,{...o},d,o.n||1,o.tr);},
 patio(g,o,d){sash(g,o,d,o.n||2);g.m('metal');for(const s of [-.09,.09])g.b(o.x+s-.015,o.y0+.95,d+.1,o.x+s+.015,o.y0+1.25,d+.15,.0);},
 gdoor(g,o,d){sash(g,o,d,o.n||2,o.y1-o.y0>2.7?.78:0);g.m('metal');for(const s of [-.1,.1])g.b(o.x+s-.02,o.y0+.8,d+.1,o.x+s+.02,o.y0+1.5,d+.17,.0);},
 door(g,o,d){g.m('door');const w=o.w-.04,x=o.x;g.b(x-w/2,o.y0,d,x+w/2,o.y1-.02,d+.06,.01);const cols=o.n||1;for(let i=0;i<cols;i++){const a=x-w/2+w*i/cols+.1,b=x-w/2+w*(i+1)/cols-.1,H=o.y1-o.y0;for(const [q,r] of [[.07,.45],[.51,.93]])closed(g,R((a+b)/2,b-a-.1,o.y0+H*q+.05,o.y0+H*r-.05),R((a+b)/2,b-a,o.y0+H*q,o.y0+H*r),d+.05,d+.1,.02);g.b(b+.0,o.y0+1,d+.06,b+.05,o.y0+1.08,d+.15,.01);}},
 sect(g,o,d){g.m('door');const n=Math.max(3,Math.round((o.y1-o.y0)/.52)),h=(o.y1-o.y0)/n;for(let i=0;i<n;i++){g.b(o.x-o.w/2,o.y0+i*h+.012,d,o.x+o.w/2,o.y0+(i+1)*h-.012,d+.08,.025);const m=Math.max(2,Math.round(o.w/.75));for(let j=0;j<m&&o.pan!==0;j++){const a=o.x-o.w/2+o.w*j/m+.09,b=o.x-o.w/2+o.w*(j+1)/m-.09;closed(g,R((a+b)/2,b-a-.09,o.y0+i*h+.13,o.y0+(i+1)*h-.13),R((a+b)/2,b-a,o.y0+i*h+.085,o.y0+(i+1)*h-.085),d+.075,d+.105,.012);}}g.m('metal');g.b(o.x-.12,o.y0+.28,d+.08,o.x+.12,o.y0+.33,d+.16,.01);},
 roll(g,o,d){g.m('door');const n=Math.round((o.y1-o.y0)/.2),h=(o.y1-o.y0)/n;for(let i=0;i<n;i++)g.b(o.x-o.w/2,o.y0+i*h,d,o.x+o.w/2,o.y0+(i+1)*h-.02,d+.07,.03);},
 louv(g,o,d){g.m('metal');const n=Math.round((o.y1-o.y0)/.16);for(let i=0;i<n;i++){const y=o.y0+(o.y1-o.y0)*i/n;g.quad([o.x-o.w/2,y,d+.18],[o.x+o.w/2,y,d+.18],[o.x+o.w/2,y+.15,d+.05],[o.x-o.w/2,y+.15,d+.05]);}},
 grid(g,o,d){g.m('frame');const n=o.n||4,r=o.r||3,f=.045;for(let i=1;i<n;i++){const x=o.x-o.w/2+o.w*i/n;g.b(x-f/2,o.y0,d+.02,x+f/2,o.y1-(o.arch?.12:0),d+.09,.0);}for(let i=1;i<r;i++){const y=o.y0+(o.y1-o.y0)*i/r;g.b(o.x-o.w/2,y-f/2,d+.02,o.x+o.w/2,y+f/2,d+.09,.0);}closed(g,shape({...o,w:o.w-.12,y0:o.y0+.06,y1:o.y1-.06}),shape(o),d+.02,d+.1,.015);},
 lancet(g,o,d){KIND.grid(g,{...o,n:2,r:5},d);}};
function sash(g,o,d,n,tr){g.m('frame');const f=.075,w=o.w/n;for(let i=0;i<n;i++){const x=o.x-o.w/2+w*(i+.5);const y1=tr?o.y0+(o.y1-o.y0)*tr:o.y1;closed(g,R(x,w-2*f,o.y0+f,y1-f),R(x,w,o.y0,y1),d+.015,d+.1,.018);if(tr)closed(g,R(x,w-2*f,y1+f*.6,o.y1-f),R(x,w,y1,o.y1),d+.015,d+.1,.018);}}
function cell(g,F,cw,h,ops=[],bare){g.M=F;if(g.L>1){if(!bare){g.m('wall');g.face([[-cw/2,0],[cw/2,0],[cw/2,h],[-cw/2,h]],0);}for(const o of ops){g.m(o.k==='door'||o.k==='sect'||o.k==='roll'?'door':'glass');g.face(shape(o),.03);}return;}g.m('wall');g.face([[-cw/2,0],[cw/2,0],[cw/2,h],[-cw/2,h]],0,WH,ops.map(shape));
 for(const o of ops){const S=shape(o),d=-(o.d??.24),t=o.t??.11;g.m('wall');for(let i=0;i<S.length;i++){const a=S[i],b=S[(i+1)%S.length];g.quad([a[0],a[1],0],[a[0],a[1],d],[b[0],b[1],d],[b[0],b[1],0]);}
  g.m(o.k==='door'||o.k==='sect'||o.k==='roll'?'door':'glass');g.face(S,d,WH);KIND[o.k](g,o,d);
  if(t){g.m('trim');const door=o.y0<.12,O=grow(o,t,door?0:t);if(door){const I=S.slice();g.ring(I,O,-.02,.075,WH,.025);}else closed(g,S,O,-.02,.075,.025);if(!door&&o.sill!==0)g.b(o.x-o.w/2-t-.06,o.y0-t-.07,0,o.x+o.w/2+t+.06,o.y0-t+.05,.2,.03);}
  if(o.shade){g.m('trim');g.b(o.x-o.w/2-.2,o.y1+t+.04,0,o.x+o.w/2+.2,o.y1+t+.14,.55,.03);}}}
/* falak: minden fal minden szintje n egyforma cella */
// szomszéd: hátrébb takarja-e a falat (0) vagy csak szűk a hely előtte (1)
// takart (0): a faldarab teljes hosszában áll előtte magasabb szomszéd; szűk (1): valahol közel van
const hid=(p,i,s,top,k,w=0)=>{if(!NB||p!==P0)return false;const a=NB[i][k];if(k)return a[Math.min(a.length-1,Math.floor(s/2.5))]>top;const n=j=>Math.max(0,Math.min(a.length-1,Math.floor(j/.5)));for(let j=n(s-w+.05);j<=n(s+w-.05);j++)if(!(a[j]>top))return false;return true;};
/* ---- utcai apróságok a falakon: ablakrács, villanyóra, ponyva, italautomata, bicikli, virágláda ---- */
let DET=false,SEED=0,KT='',FR=0,ROOM=9;
const pick=(i,m,f,k)=>hsh(SEED+i*17.3+m*5.7+f*3.1+k*11.9);
function wheel(g,x,y,r,z){const n=10;for(let k=0;k<n;k++){const a=k/n*6.2832,b=(k+1)/n*6.2832;K.beam(g,[x+Math.cos(a)*r,y+Math.sin(a)*r,z],[x+Math.cos(b)*r,y+Math.sin(b)*r,z],.022,WH);}for(let k=0;k<4;k++){const a=k*.785;K.beam(g,[x+Math.cos(a)*r,y+Math.sin(a)*r,z],[x-Math.cos(a)*r,y-Math.sin(a)*r,z],.007,WH);}}
function bicycle(g,x,z){g.m('metal');wheel(g,x-.52,.33,.33,z);wheel(g,x+.52,.33,.33,z);g.m('acc');const B=(a,b,r=.02)=>K.beam(g,[x+a[0],a[1],z],[x+b[0],b[1],z],r,WH);B([-.52,.33],[-.02,.3]);B([-.02,.3],[-.18,.82]);B([-.52,.33],[-.15,.72]);B([-.02,.3],[.36,.76]);B([-.15,.72],[.36,.78]);B([.34,.95],[.52,.33]);g.m('metal');g.b(x-.32,.82,z-.06,x-.06,.88,z+.06,.02);g.b(x+.26,.95,z-.26,x+.34,.99,z+.26,.01);}
/* italautomata: színes doboz világító előlappal, márkanév nélkül */
function vending(g,x){g.m('door');g.b(x-.5,-.25,.08,x+.5,1.86,.78,.03);g.m('text');g.b(x-.43,.82,.77,x+.43,1.74,.8,0);if(g.L<2){for(let r=0;r<3;r++)for(let k=0;k<5;k++){g.m(['door','glass','leaf','acc','door'][(k+r*2)%5]);g.b(x-.36+k*.16,.92+r*.28,.8,x-.27+k*.16,1.1+r*.28,.83,0);}g.m('metal');g.b(x-.3,.2,.77,x+.3,.42,.8,0);g.b(x+.32,.5,.77,x+.4,.72,.81,0);}}
function planter(g,x,w,s){g.m('door');g.b(x-w/2,-.2,.1,x+w/2,.42,.52,.02);g.m('leaf');const n=Math.max(1,Math.round(w/.42));for(let k=0;k<n;k++){const u=x-w/2+w*(k+.5)/n,r=.24+hsh(s+k)*.08,H=.42+hsh(s+k+9)*.3,o=g.M;g.M=shift(o,u,0,.31);disc(g,0,.38,0,r*.7,H*.5,6,r);disc(g,0,.38+H*.5,0,r,H*.6,6,r*.25);g.M=o;}}
function extra(g,p,F,i,m,n,cw,f,h,y,ops){if(g.L>1)return;const s=cw*(m+.5),e=cw*(m+1),win_=ops.find(o=>o.y0>.4),near=NB?NB[i][2][Math.min(NB[i][2].length-1,Math.floor(s/2.5))]:0,gr=NB?NB[i][3][Math.min(NB[i][3].length-1,Math.floor(s))]:0,front=i===FR||near===1;
 if(NB&&hid(p,i,s,y+1,1))return;
 // rács egy-egy ablak alá
 if(f>0&&win_&&near<2){if(win_.w<1.6&&/apart|resid|house|semi|terr|hotel|dorm|unknown|shop|food/.test(KT)&&pick(i,m,f,2)<.14){g.M=shift(F,s+win_.x,y);const w=win_.w/2+.12;rail(g,-w,w,win_.y0-.12,.26,{h:.62,gap:.14});for(const q of [-w,w])rail(g,.02,.26,win_.y0-.12,0,{side:q,h:.62});}}
 if(f>0||near===2||Math.abs(gr)>.5)return;const G_=shift(F,0,gr),dr=ops.some(o=>o.y0<.12),shop=/shop|food|market|commercial|kiosk|hotel/.test(KT)||SG.some(q=>Math.hypot(q[0]-F.o[0]-F.d[0]*s,q[1]-F.o[2]-F.d[1]*s)<q[2]+cw);if(!front)return;
 g.M=G_;const k=pick(i,m,f,3);
 if(!dr){if(m<n-1&&pick(i,m,f,4)<.12&&(!win_||cw-win_.w>.8)){g.m('unit');g.b(e-.2,1.15,0,e+.2,1.75,.16,.02);g.m('metal');g.b(e-.03,1.75,.03,e+.03,y+h-.1,.09,0);g.b(e-.1,1.4,.16,e+.1,1.6,.18,0);}
  if(shop&&k<.2)vending(g,s);else if(k<(shop?.5:.17))planter(g,s,Math.min(1.7,cw*.5),SEED+m);else if(k<(shop?.6:.23)&&g.L<1)bicycle(g,s,.32);else if(shop&&k<.7){g.m('door');g.b(s-.5,-.2,.12,s+.02,.4,.6,.02);g.b(s-.38,.4,.16,s-.0,.76,.52,.02);g.b(s+.1,-.2,.14,s+.52,.24,.54,.02);}}
 g.M=null;}
/* ereszcsövek a sarkoknál; valódi boltoknál ponyva */
function pipes(g,b){const p=b.p,h=b.h;if(h<2.6)return;const list=(b.sg||[]).slice(),keep=SG;
 p.forEach((_,i)=>{const F=frame(p,i),L=F.L,nb=NB&&NB[i];if(g.L<2&&L>5&&!(nb&&nb[0][0]>h*.6)&&!/office|castle|religious/.test(KT)){g.M=F;g.m('unit');const z=.13;g.b(.3,.12,z,.42,h-.12,z+.12,.02);g.b(.22,h-.3,.02,.5,h-.05,z+.2,.02);for(let y=1.6;y<h-1;y+=2.8)g.b(.27,y,0,.45,y+.07,z+.14,0);g.b(.3,.05,z,.42,.2,z+.3,.02);}
  // valódi üzlet a térképről: a neve a játékban külön táblán van, itt csak a hangulata
  for(const q of list){const dx=q[0]-F.o[0],dz=q[1]-F.o[2],s=dx*F.d[0]+dz*F.d[1],d=dx*F.n[0]+dz*F.n[1];if(Math.abs(d)>.6||s<0||s>L)continue;const near=nb?nb[2][Math.min(nb[2].length-1,Math.floor(s/2.5))]:0;if(near===2)continue;
   const w=Math.min(q[2]+.5,s-.1,L-s-.1);if(w>.8){SG=[];const R_=RM;RM=9;g.M=F;awning(g,s-w,s+w,2.95,1,.4);RM=R_;SG=keep;}}});g.M=null;}
let ST=0; // úttest közel a falhoz: 1 = nincs földszinti terasz, 2 = erkély sem
function walls(g,p,y0,floors,bay,fn){const cut={},far=g.L>1;p.forEach((_,i)=>{const F=frame(p,i),L=F.L,b=typeof bay==='function'?bay(i,L):bay,n=Math.max(1,Math.round(L/b)),cw=L/n;let y=y0;if(far&&p===P0){const H=floors.reduce((a,b)=>a+b,0);const all=hid(p,i,L/2,y0+H-.3,0,L/2);if(all)return;g.M=F;g.m('wall');g.quad([0,y0,0],[L,y0,0],[L,y0+H,0],[0,y0+H,0]);}floors.forEach((h,f)=>{for(let m=0;m<n;m++){if(hid(p,i,cw*(m+.5),y+h-.3,0,cw/2))continue;const C=shift(F,cw*(m+.5),y),r=(L<1.6||cw<1.5)?{}:fn({i,L,f,m,n,cw,h,top:f===floors.length-1})||{};if(r.ops)r.ops=r.ops.map(o=>({...o,w:Math.min(o.w,2*(cw/2-Math.abs(o.x)-.005)),y1:Math.min(o.y1,h-.005),y0:Math.max(0,Math.min(o.y0,o.y0>.12?Math.max(.15,h-1.1):o.y0))})).filter(o=>o.w>.2&&o.y1-o.y0>.3&&(!o.arch||o.y1-o.y0>o.w/2+.1)&&(o.k!=='cir'||o.y1-o.y0>o.w-.05));cell(g,C,cw,h,r.ops||[],far&&p===P0);if(r.add&&!hid(p,i,cw*(m+.5),y+1,1)){g.M=C;ST=NB&&p===P0?NB[i][2][Math.min(NB[i][2].length-1,Math.floor(cw*(m+.5)/2.5))]:0;r.add(g,cw);ST=0;}if(DET&&p===P0&&L>2)extra(g,p,F,i,m,n,cw,f,h,y,r.ops||[]);if(f===0)for(const o of r.ops||[])if(o.y0<.12)(cut[i]=cut[i]||[]).push([cw*(m+.5)+o.x-o.w/2-.12,cw*(m+.5)+o.x+o.w/2+.12]);}y+=h;});});g.M=null;return cut;}
/* ---- kiegészítők ---- */
function rail(g,x0,x1,y,z,o={}){g.m('metal');if(g.L>1){if(o.side!==undefined)return;const h=o.h||1;g.quad([x0,y+h-.1,z],[x1,y+h-.1,z],[x1,y+h,z],[x0,y+h,z]);return;}const W=g.lod?.03:.014;const P=(a,q,b,c,r,d,v)=>o.side!==undefined?g.b(o.side+b,q,a,o.side+d,r,c,v):g.b(a,q,z+b,c,r,z+d,v),L=x1-x0,H=o.h||1;P(x0,y+H-.06,-.045,x1,y+H,.045,.015);P(x0,y+.1,-.02,x1,y+.15,.02,0);const n=Math.max(1,Math.round(L/((o.gap||.17)*(g.lod?2.4:1))));for(let i=1;i<n;i++){const x=x0+L*i/n;P(x-W,y+.14,-W,x+W,y+H-.05,W,0);}const k=Math.max(1,Math.round(L/1.5));for(let i=0;i<=k;i++){const x=x0+L*i/k;P(x-.035,y,-.035,x+.035,y+H,.035,.01);}}
const byS=(g,y,lo,hi,w)=>{const m=g.M;return SG.length&&m&&m.o[1]+y>lo&&m.o[1]+y<hi&&SG.some(s=>Math.hypot(s[0]-m.o[0],s[1]-m.o[2])<s[2]+w);};
function balcony(g,x0,x1,y,dp=1.15,o={}){if(byS(g,y,2.2,4.8,(x1-x0)/2+.2)||ST===2||ST&&g.M&&g.M.o[1]+y<2.4)return;g.m('trim');g.b(x0-.08,y-.2,0,x1+.08,y,dp+.08,.045);if(o.solid){g.m('acc');for(const [a,b,c,d] of [[x0-.02,dp-.1,x1+.02,dp],[x0-.02,0,x0+.08,dp],[x1-.08,0,x1+.02,dp]])g.b(a,y-.02,b,c,y+.92,d,.02);g.b(x0-.07,y+.9,dp-.15,x1+.07,y+1,dp+.05,.025);for(const x of [x0+.03,x1-.03])g.b(x-.1,y+.9,0,x+.1,y+1,dp,.02);}else{rail(g,x0,x1,y,dp-.04);for(const s of [x0+.02,x1-.02])rail(g,.04,dp-.05,y,0,{side:s});}}
function disc(g,x,y,z,r,h,n=12,r2=r){if(g.L>1){if(Math.max(r,r2)<.3&&h<4||h<.2)return;n=Math.min(n,8);}else if(g.L)n=Math.min(n,r<.5?6:10);for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,P=(t,q,v)=>[x+Math.cos(t)*q,v,z-Math.sin(t)*q];g.quad(P(a,r,y),P(b,r,y),P(b,r2,y+h),P(a,r2,y+h));g.tri(P(a,r2,y+h),P(b,r2,y+h),[x,y+h,z]);}}
function vent(g,x,z,y){g.m('metal');disc(g,x,y,z,.13,.7,10);disc(g,x,y+.7,z,.24,.05,10);disc(g,x,y+.75,z,.24,.14,10,.03);}
function hut(g,x,z,y,w=3,d=2.6,h=2.3){g.m('wall');g.b(x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,.02);g.m('trim');g.b(x-w/2-.18,y+h,z-d/2-.18,x+w/2+.18,y+h+.22,z+d/2+.18,.05);g.m('door');g.b(x-.45,y,z+d/2,x+.45,y+2,z+d/2+.07,.02);g.m('metal');for(let i=0;i<4;i++)g.b(x+w/2,y+1.1+i*.18,z-.4,x+w/2+.05,y+1.2+i*.18,z+.4,.0);}
function lampW(g,x,y){g.m('metal');g.b(x-.05,y,0,x+.05,y+.1,.14,.01);disc(g,x,y-.12,.17,.1,.24,10);}
function canopy(g,x0,x1,y,dp=1.4,post=0){g.m('trim');g.b(x0,y,0,x1,y+.2,dp,.045);if(post&&RM>dp+.3){g.m('metal');for(const x of [x0+.15,x1-.15])g.b(x-.06,-.35,dp-.25,x+.06,y,dp-.13,.02);}}
function steps(g,x0,x1,dp,n=3,h=.4){dp=Math.min(dp,RM-.15);if(dp<.2)return;g.m('base');for(let k=0;k<n;k++)g.b(x0-.1*0,-h,0,x1,-h+h*(n-k)/n-.0,dp*(k+1)/n,.025);}
/* tábla térbeli betűkkel; az F a régi felirat alja, a tábla ennek a közepére kerül */
function text(g,s,F,size,depth=.14,max=99){if(s==='P'){letters(g,s,F,size,depth);return;}let w=0;for(const c of s)w+=(GLYPH[c]||[600])[0]*.00042;const k=Math.min(1,max/(w+.52)),W=(w+.52)*k/2,H=.43*k,y=size*.5;if(k<.4)return;g.M=F;g.m('sign');g.b(-W,y-H,-.16,W,y+H,.12,0);if(g.L>1)return;g.m('sign');letters(g,s,shift(F,0,y-.21*k,.12),.42*k,.075);}
function letters(g,s,F,size,depth=.14){if(g.L>1&&size<.7)return;const k=size/1000;let W=0;for(const c of s)W+=(GLYPH[c]||[600])[0];let x=-W*k/2;g.M=F;g.m('text');for(const c of s){const q=GLYPH[c];if(!q){x+=.6*size;continue;}const t=q[1];for(let i=0;i<t.length;i+=6)g.tri([x+t[i]*k,t[i+1]*k,depth],[x+t[i+2]*k,t[i+3]*k,depth],[x+t[i+4]*k,t[i+5]*k,depth]);if(g.L<2){g.m('textD');for(const r of q[2])for(let i=0,n=r.length;i<n;i+=2){const j=(i+2)%n,a=[x+r[i]*k,r[i+1]*k],b=[x+r[j]*k,r[j+1]*k];g.quad([a[0],a[1],0],[b[0],b[1],0],[b[0],b[1],depth],[a[0],a[1],depth]);}g.m('text');}x+=q[0]*k;}}
const mid=p=>{const A=area(p);let x=0,z=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length],c=a[0]*b[1]-b[0]*a[1];x+=(a[0]+b[0])*c;z+=(a[1]+b[1])*c;});return [x/6/A,z/6/A];};
const inP=(p,x,z)=>{let v=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])v=!v;return v;};
// tetőre rakás a főhomlokzat irányában, csak ahol belefér
function onRoof(g,p,i,y,list){const F=frame(p,i),c=mid(p),I=off(p,-1.4);for(const [k,u,v,...a] of list){const x=c[0]+F.d[0]*u+F.n[0]*v,z=c[1]+F.d[1]*u+F.n[1]*v;if(!inP(I,x,z))continue;g.M={o:[x,0,z],d:F.d,n:F.n,s:1};({vent,hut})[k](g,0,0,y,...a);}g.M=null;}
const clip=(P,nx,nz,c)=>{const o=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length],da=a[0]*nx+a[1]*nz-c,db=b[0]*nx+b[1]*nz-c;if(da>=0)o.push(a);if(da*db<0){const t=da/(da-db);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}});return o;};
let gables;
const longest=p=>{let b=0,k=0;p.forEach((_,i)=>{const L=frame(p,i).L;if(L>b){b=L;k=i;}});return k;};
const lv=(h,y0,fh)=>{const n=Math.max(1,Math.round((h-y0)/fh));return Array(n).fill((h-y0)/n);};
// a lábazat az ajtó alatt is végigfut (különben belátni a ház alá), magasabb küszöb elé lépcsőfok kerül; low: a fal a földtől indul, ott az ajtó átvágja
const plinth=(g,p,y0,cut,o=.1,low)=>{g.m('base');band(g,p,0,o,-.05,y0,low?{cut,c:.03}:{c:.03});if(!low&&y0>.24&&!(g.L>1))for(const i in cut)for(const [a,b] of cut[i])if(b-a<4){g.M=frame(p,+i);g.b(a+.02,-.4,0,b-.02,y0/2,o+.3,.02);}g.M=null;};
const win=(x=0,w=1.15,y0=.95,y1=2.3,o={})=>({x,w,y0,y1,k:'win',...o});
/* ================= típusok: mind bármilyen sokszögre ================= */
const T={
 apartments(g,p,h,F){const y0=.45,fl=lv(h,y0,3);const cut=walls(g,p,y0,fl,(i,L)=>3.3,({i,f,m,n})=>{const mn=i===F,d=mn&&m===n>>1;if(f===0)return d?{ops:[{x:0,w:1.7,y0:0,y1:2.35,k:'gdoor',t:.18}],add:(g,cw)=>{canopy(g,-1.35,1.35,2.6,1.3);lampW(g,-1.25,1.9);lampW(g,1.25,1.9);steps(g,-1.2,1.2,1.1,3,y0+.05);}}:{ops:[win()]};
   if(n>1&&(mn?!d:m%2===1))return {ops:[{x:0,w:1.7,y0:.05,y1:2.35,k:'patio'}],add:(g,cw)=>balcony(g,-1.3,1.3,.02)};return {ops:[win()]};});plinth(g,p,y0,cut);g.m('trim');let y=y0;fl.forEach((q,f)=>{if(f)band(g,p,0,.1,y-.14,y+.1);y+=q;});flatRoof(g,p,h,.55);onRoof(g,p,F,h+.05,[['hut',0,-1],['vent',-3.2,1],['vent',-3.9,.2]]);},
 modern(g,p,h,F){const y0=.35,fl=lv(h,y0,3);const cut=walls(g,p,y0,fl,3.5,({i,f,m,n,h:fh,top})=>{const mn=i===F,st=mn&&m===n>>1;if(st)return {ops:[f===0?{x:0,w:1.3,y0:0,y1:2.3,k:'gdoor',n:1,t:.16}:{x:0,w:1.3,y0:.0,y1:top?fh-.5:fh,k:'fix',n:1,t:0,d:.3}],add:g=>{g.m('trim');for(const s of [-1,1])g.b(s*.86-.16,0,0,s*.86+.16,fh,.24,.02);if(f===0)canopy(g,-1.2,1.2,2.5,1.2);}};
   if(f&&n>1&&(m===0||m===n-1)&&(mn||n>2))return {ops:[{x:0,w:1.9,y0:.05,y1:2.35,k:'patio'}],add:g=>balcony(g,-1.6,1.6,.02,1.35,{solid:1})};return {ops:[win(0,1.5,.9,2.3)]};});plinth(g,p,y0,cut);g.m('trim');band(g,p,-.3,.45,h-.05,h+.22,{c:.05});band(g,p,-.3,.02,h+.2,h+.75);g.m('flat');cap(g,off(p,-.2),h+.25);
   g.m('trim');},
 panel(g,p,h,F){const y0=.5,fl=lv(h,y0,2.95);const cut=walls(g,p,y0,fl,3.2,({i,L,f,m,n,cw,h:fh})=>{const mn=i===F,d=mn&&m===n>>1,joint=g=>{g.m('trim');for(const s of [-1,1])g.b(s*cw/2-.045,0,-.02,s*cw/2+.045,fh,.05,.015);g.b(-cw/2,-.05,-.02,cw/2,.05,.05,.015);};
   if(f===0&&d)return {ops:[{x:0,w:1.9,y0:0,y1:2.3,k:'gdoor',t:.14}],add:g=>{joint(g);canopy(g,-1.45,1.45,2.5,1.7,1);steps(g,-1.4,1.4,1.7,3,y0+.05);}};if(L<6)return {ops:[win(0,.8,1.1,2.1,{n:1})],add:joint};
   if(f&&m%3===1)return {ops:[{x:-.45,w:.85,y0:.05,y1:2.3,k:'patio',n:1,t:.06},{x:.6,w:1.05,y0:.9,y1:2.3,k:'win',n:1,t:.06,sill:0}],add:g=>{joint(g);g.m('trim');g.b(-cw/2+.08,-.12,0,cw/2-.08,.04,1.1,.03);g.m('acc');g.b(-cw/2+.08,.1,1.02,cw/2-.08,1.0,1.1,.02);g.m('trim');for(const s of [-1,1])g.b(s*(cw/2-.12)-.05,-.1,0,s*(cw/2-.12)+.05,fh-.12,1.12,.02);g.m('metal');g.b(-cw/2+.1,1.0,1.03,cw/2-.1,1.06,1.09,.01);}};
   return {ops:[win(0,1.75,.9,2.25,{n:3,t:.07})],add:joint};});plinth(g,p,y0,cut);flatRoof(g,p,h,.7);onRoof(g,p,F,h+.05,[['hut',0,0,4,3.4,2.6],['vent',4.5,1],['vent',5.2,1],['vent',-4.4,-1],['vent',-5.1,-1]]);},
 house(g,p,h,F){const y0=.4,fl=lv(h,y0,3);let door=0;const cut=walls(g,p,y0,fl,3.2,({i,f,m,n})=>{const mn=i===F;if(mn&&f===0&&m===n>>1&&!door){door=1;return {ops:[{x:0,w:1.05,y0:0,y1:2.15,k:'door',t:.17}],add:g=>{steps(g,-1,1,1,2,y0+.05);lampW(g,.95,1.6);}};}return {ops:[win(0,1.25,.85,2.1,{t:.15})]};});plinth(g,p,y0,cut,.12);const R_=gables(g,p,F,h,.62);
   const c=mid(p),f=frame(p,F),x=c[0]+f.d[0]*2.2-f.n[0]*1.2,z=c[1]+f.d[1]*2.2-f.n[1]*1.2,y=R_&&R_.at&&R_.at(x,z);if(y)stack(g,p,F,x,z,y-.4,R_.top+.7);},
 garage(g,p,h,F){const N=p.length,LF=frame(p,F).L,cut=walls(g,p,.12,[h-.12],3,({i,L,cw})=>L>LF*.8?{ops:[{x:0,w:2.45,y0:0,y1:2.05,k:'sect',t:.12,d:.2}],add:g=>{g.m('trim');for(const s of [-1,1])g.b(s*cw/2-.12,-.1,0,s*cw/2+.12,h-.2,.14,.03);}}:{});plinth(g,p,.12,cut,.06);flatRoof(g,p,h,.28);const f=frame(p,F),n=Math.round(f.L/3),c=mid(p);for(let k=0;k<n;k++){const u=(k+.5)*f.L/n-f.L/2;onRoof(g,p,F,h+.05,[['vent',u,1.8]]);}},
 office(g,p,h,F){const y0=.25,fl=lv(h,y0,3.6);const cut=walls(g,p,y0,fl,2.4,({i,f,m,n,cw,h:fh})=>{const d=i===F&&f===0&&m===n>>1;return {ops:[d?{x:0,w:cw-.2,y0:0,y1:fh-.35,k:'gdoor',t:0,d:.2}:{x:0,w:cw-.2,y0:.12,y1:fh-.35,k:'fix',n:1,tr:.3,t:0,d:.2}],add:g=>{g.m('frame');for(const s of [-1,1])g.b(s*cw/2-.09,0,-.02,s*cw/2+.09,fh,.16,.02);if(d)canopy(g,-cw/2-.4,cw/2+.4,fh-.3,1.6);}};});plinth(g,p,y0,cut,.18);g.m('frame');let y=y0;fl.forEach((q,f)=>{y+=q;if(f<fl.length-1)band(g,p,0,.2,y-.32,y+.1);});g.m('trim');band(g,p,-.35,.28,h-.3,h+.6,{c:.05});g.m('flat');cap(g,off(p,-.3),h+.05);const f0=shift(frame(p,F),frame(p,F).L/2,y0+fl[0]+.12,.2);const n=Math.max(1,Math.round(f0.L/2.4)),cw=f0.L/n;text(g,'OFFICE',shift(frame(p,F),cw*((n>>1)+.5),y0+fl[0]-.02,1.35),.72,.18);onRoof(g,p,F,h+.05,[['hut',-3,0],['vent',4.6,-1]]);},
 supermarket(g,p,h,F){const y0=.2,LF=frame(p,F).L,fh=h-y0,sh=(i,m,n)=>i===F&&m>0&&m<n-1;const cut=walls(g,p,y0,[fh],4,({i,m,n,cw})=>{if(i===F){if(m===n>>1)return {ops:[{x:0,w:cw-.5,y0:0,y1:2.75,k:'gdoor',n:4,t:.12,d:.5}]};if(sh(i,m,n))return {ops:[{x:0,w:cw-.3,y0:.25,y1:2.95,k:'fix',n:2,tr:.74,t:.1,sill:0}]};return {};}if(m%2)return {ops:[{x:0,w:2.3,y0:fh-1.35,y1:fh-.6,k:'fix',n:2,t:.08,sill:0}]};return i===(F+2)%p.length&&m===0?{ops:[{x:0,w:2.8,y0:0,y1:2.8,k:'roll'}]}:{};});plinth(g,p,y0,cut,.15);flatRoof(g,p,h,.65);const n=Math.max(1,Math.round(LF/4)),cw=LF/n,x=cw*((n>>1)+.5),f=frame(p,F),w=Math.min(LF*.42,13);g.M=shift(f,x,0);g.m('acc');g.b(-w/2,h-1.05,-1.2,w/2,h+1.35,1.5,.07);g.m('metal');for(const s of [-1,1])g.b(s*(w/2-.4)-.1,0,1.1,s*(w/2-.4)+.1,h-1,1.3,.03);g.m('acc');text(g,'SUPERMARKET',shift(f,x,h-.28,1.5),w/11.2,.16);onRoof(g,p,F,h+.05,[['vent',-3,-4],['vent',0,-4],['vent',3,-4]]);
   g.M=shift(f,LF*.12,0,1.6);g.m('metal');if(RM>2.5)for(let k=0;k<4;k++){const X=k*.42-.6;g.b(X-.02,.0,-.4,X+.02,.95,-.36,0);g.b(X-.02,.0,.36,X+.02,.8,.4,0);g.b(X-.02,.9,-.4,X+.02,.94,.4,0);}g.b(-.75,0,-.42,.8,.06,.42,.01);g.M=null;},
 fuel(g,p,h,F,b){const y0=.2,fh=h-y0,f=frame(p,F),LF=f.L;const cut=walls(g,p,y0,[fh],2.9,({i,m,n,cw})=>i===F?{ops:[m===n>>1?{x:0,w:1.8,y0:0,y1:2.4,k:'gdoor',t:.1}:{x:0,w:cw-.5,y0:.7,y1:2.4,k:'fix',n:1,t:.1}]}:m%2?{ops:[{x:0,w:1.3,y0:1.6,y1:2.3,k:'fix',t:.08}]}:{});plinth(g,p,y0,cut,.12);g.m('trim');band(g,p,-.25,.32,h-.55,h+.45,{c:.05});g.m('flat');cap(g,off(p,-.2),h+.05);onRoof(g,p,F,h+.05,[]);const S=b&&b.fs||'FUEL',big=S==='FUEL'&&LF>8;text(g,S,shift(f,big?LF/2-LF*.14:LF/2,h-.38,.32),Math.min(.95,LF*.8/(S.length*.74)),.14);if(big)text(g,'SHOP',shift(f,LF/2+LF*.24,h-.3,.32),.5,.12);
   // védőtető és kútoszlopok a bolt előtt
   if(!FUEL)return;const C=shift(f,LF/2,0,9.5),w=8.4,d=4.9,H=5.1;g.M=C;g.m('trim');g.b(-w,H,-d,w,H+1,d,.07);g.m('metal');g.b(-w-.09,H+.12,-d-.09,w+.09,H+.28,d+.09,.03);for(const x of [-5.6,-1.9,1.9,5.6])for(const z of [-2.4,2.4]){g.m('acc');g.b(x-.55,H-.07,z-.4,x+.55,H+.01,z+.4,.02);}
   for(const x of [-4.4,4.4])island(g,shift(C,x,0,0),H);
   g.m('trim');text(g,'FUEL',shift(C,0,H+.45,d),.42,.1);
   // ártábla
   g.M=shift(f,LF/2+11.2,0,14.5);g.m('base');g.b(-1.1,0,-.35,1.1,.25,.35,.05);g.m('trim');g.b(-.9,.25,-.2,.9,5.4,.2,.06);g.m('acc');for(let k=0;k<4;k++)g.b(-.72,1.4+k*.72,.19,.72,1.98+k*.72,.25,.02);g.m('trim');text(g,'FUEL',shift(g.M,0,4.6,.2),.42,.08);},
 school(g,p,h,F){const y0=.5,fl=lv(h,y0,3.3),cen=(i,m,n)=>i===F&&m===n>>1;const cut=walls(g,p,y0,fl,(i,L)=>4,({i,f,m,n,cw,h:fh})=>{if(cw<3)return {ops:[win()]};if(cen(i,m,n)){const b=g=>{g.m('trim');for(const s of [-1,1])g.b(s*(cw/2-.12)-.22,-.02,0,s*(cw/2-.12)+.22,fh+.02,.42,.03);};return f===0?{ops:[{x:0,w:2.5,y0:0,y1:2.6,k:'gdoor',n:2,t:.16}],add:g=>{b(g);canopy(g,-1.9,1.9,2.85,2,1);steps(g,-1.9,1.9,1.9,4,y0+.05);}}:{ops:[{x:0,w:2.6,y0:.7,y1:2.7,k:'fix',n:3,tr:.7}],add:b};}return {ops:[{x:-cw/4+.06,w:1.45,y0:.95,y1:2.65,k:'win',tr:.7},{x:cw/4-.06,w:1.45,y0:.95,y1:2.65,k:'win',tr:.7}]};});plinth(g,p,y0,cut,.14);g.m('trim');let y=y0;fl.forEach((q,f)=>{if(f)band(g,p,0,.09,y-.1,y+.12);y+=q;});flatRoof(g,p,h,.6);const f=frame(p,F),n=Math.max(1,Math.round(f.L/4)),x=f.L/n*((n>>1)+.5);
   g.M=shift(f,x,0);g.m('trim');g.b(-2.3,h-.05,-.5,2.3,h+2.3,.45,.05);g.b(-2.5,h+2.25,-.6,2.5,h+2.48,.58,.05);
   g.M=shift(f,x,h+1.6,.45);g.m('metal');const c=[],q=[];for(let k=0;k<=20;k++){const t=-k/20*6.2832;c.push([Math.cos(t)*.42,Math.sin(t)*.42]);q.push([Math.cos(t)*.54,Math.sin(t)*.54]);}g.ring(c,q,-.02,.1,WH,.02);g.b(-.02,-.03,0,.02,.32,.06,0);g.b(-.02,-.02,0,.24,.02,.06,0);text(g,'SCHOOL',shift(f,x,h+.36,.45),.52,.12);onRoof(g,p,F,h+.05,[['vent',5,0],['vent',7,0]]);
   if(RM>4){g.M=shift(f,x+f.L*.27,0,3.2);g.m('metal');disc(g,0,0,0,.3,.15,10);disc(g,0,.1,0,.055,7.4,8,.035);g.m('acc');g.b(.05,6.3,-.02,1.7,7.3,.02,0);}g.M=null;},
 warehouse(g,p,h,F){const y0=1.1,f=frame(p,F),LF=f.L;const cut=walls(g,p,0,[h],5.2,({i,m,n,cw})=>{const rib=g=>{g.m('wall');const k=Math.round(cw/.65);for(let j=0;j<=k;j++){const x=-cw/2+cw*j/k;if(i===F&&Math.abs(x)<2.3)g.b(x-.05,5.1,0,x+.05,h-.3,.07,.02);else g.b(x-.05,.3,0,x+.05,h-.3,.07,.02);}};
    if(i===F&&m%2===1)return {ops:[{x:0,w:3,y0:y0,y1:y0+3.1,k:'sect',pan:0,t:.2,sill:0}],add:g=>{rib(g);g.m('door');g.b(-1.85,y0+3.1,0,1.85,y0+3.75,.7,.06);for(const s of [-1,1]){g.b(s*1.72-.17,y0,0,s*1.72+.17,y0+3.2,.65,.05);g.b(s*1.1-.16,y0-.55,0,s*1.1+.16,y0-.05,.95,.04);}g.m('base');g.b(-2.2,-.05,0,2.2,y0-.05,.75,.04);}};if(i===F&&m===0)return {ops:[{x:0,w:1.1,y0:0,y1:2.2,k:'door',t:.12}],add:g=>{rib(g);canopy(g,-1,1,2.45,1.1);}};return {ops:i===F?[]:[{x:0,w:cw-1,y0:h-2.6,y1:h-1.4,k:'fix',n:3,t:.08,sill:0}],add:rib};});plinth(g,p,.3,cut,.14,1);const U=f.d;g.m('trim');flatRoof(g,p,h,.5);onRoof(g,p,F,h+.05,[...Array(9)].map((_,k)=>['vent',(k-4)*5.5,1]).concat([]));
   const c=mid(p);for(const u of [-.32,-.11,.11,.32])for(const v of [5]){const X=[c[0]+U[0]*LF*u+f.n[0]*v,c[1]+U[1]*LF*u+f.n[1]*v];if(!inP(off(p,-3),...X))continue;g.M={o:[X[0],h,X[1]],d:f.d,n:f.n,s:1};g.m('trim');g.b(-2.2,0,-1,2.2,.55,1,.04);g.m('glass');g.quad([-2,.55,.85],[2,.55,.85],[2,.95,0],[-2,.95,0]);g.quad([2,.55,-.85],[-2,.55,-.85],[-2,.95,0],[2,.95,0]);g.tri([2,.55,.85],[2,.55,-.85],[2,.95,0]);g.tri([-2,.55,-.85],[-2,.55,.85],[-2,.95,0]);}text(g,'WAREHOUSE',shift(f,LF/2,h-2.7,.1),1.5,.18);},
 church(g,p,h,F){const y0=.5,f=frame(p,F),yt=h*.62,fh=yt-y0;const cut=walls(g,p,y0,[fh],(i,L)=>i===F?L:4.2,({i,m,n,cw,L})=>{if(i===F)return {ops:[{x:0,w:1,y0:3.6,y1:3.7,k:'fix',t:0,d:.02}]};if(L<8)return {ops:[{x:0,w:.9,y0:2,y1:fh-1.1,k:'lancet',arch:1,t:.16}]};return {ops:[{x:0,w:1.25,y0:1.6,y1:fh-1,k:'lancet',arch:1,t:.2}],add:g=>{g.m('trim');g.b(-cw/2-.22,-y0,0,-cw/2+.22,fh*.55,.75,.05);g.b(-cw/2-.2,fh*.5,0,-cw/2+.2,fh*.86,.42,.05);}};});plinth(g,p,y0,cut,.2);g.m('trim');band(g,p,0,.16,yt-.35,yt-.05);
   gables(g,p,F,yt,1.15,{plain:1});
   // torony a bejárat tengelyében, az alaprajzon belül
   let s=Math.min(5.2,f.L*.55);while(s>1.6&&![[-1,1],[1,1]].every(([a,b])=>inP(p,f.o[0]+f.d[0]*(f.L/2+a*s/2)-f.n[0]*(s-.8),f.o[2]+f.d[1]*(f.L/2+a*s/2)-f.n[1]*(s-.8))))s*=.85;const Hh=Math.max(h*1.32,h*.62+6),sq=[[-s/2,.7],[-s/2,.7-s],[s/2,.7-s],[s/2,.7]].map(([x,z])=>[f.o[0]+f.d[0]*(f.L/2+x)+f.n[0]*z,f.o[2]+f.d[1]*(f.L/2+x)+f.n[1]*z]);if(area(sq)<0)sq.reverse();const ti=sq.map((_,i)=>i).find(i=>frame(sq,i).n[0]*f.n[0]+frame(sq,i).n[1]*f.n[1]>.9),A=[Hh*.5,Hh*.2,Hh*.3];
   walls(g,sq,0,A,99,({i,f:fl,h:q})=>fl===0?i===ti?{ops:[{x:0,w:1.9,y0:.1,y1:3.6,k:'door',n:2,arch:1,t:.3}],add:g=>{steps(g,-1.7,1.7,1.5,3,.12);}}:{}:fl===1?{ops:[{x:0,w:.8,y0:.6,y1:q-.6,k:'lancet',arch:1,t:.14}]}:{ops:[{x:0,w:1.7,y0:.7,y1:q-.8,k:'louv',arch:1,t:.22}]});
   g.m('trim');for(const y of [A[0],A[0]+A[1]])band(g,sq,0,.18,y-.12,y+.14);band(g,sq,-.2,.36,Hh-.25,Hh+.2,{c:.06});g.m('roof');const m=mid(sq),ap=[m[0],Hh+s*1.45,m[1]],ee=off(sq,.3),mm=off(sq,-s*.2);sq.forEach((_,i)=>{const j=(i+1)%4,V=(q,y)=>[q[0],y,q[1]];g.quad(V(ee[j],Hh+.2),V(ee[i],Hh+.2),V(mm[i],Hh+.95),V(mm[j],Hh+.95));g.tri(V(mm[j],Hh+.95),V(mm[i],Hh+.95),ap);});g.M={o:ap,d:f.d,n:f.n,s:1};g.m('metal');disc(g,0,-.1,0,.16,.3,8);g.b(-.06,0,-.06,.06,1.7,.06,.01);g.b(-.45,1,-.05,.45,1.12,.05,.01);g.M=null;}};
/* ================= 2. rész: általános tető és a többi épülettípus ================= */
let FUEL=true;const hsh=n=>{const s=Math.sin(n*127.1+3.7)*43758.5453;return s-Math.floor(s);};
/* Egyenes váz (straight skeleton): minden falból egyforma lejtés indul befelé, a síkok ott találkoznak, ahol összeérnek. Bármilyen egyszerű sokszögre működik. */
function skeleton(P){const N=P.length,p=P.map((q,i)=>[q[0]+(hsh(i)-.5)*4e-4,q[1]+(hsh(i+99)-.5)*4e-4]),E=p.map((a,i)=>{const b=p[(i+1)%N],L=Math.hypot(b[0]-a[0],b[1]-a[1]),d=[(b[0]-a[0])/L,(b[1]-a[1])/L],m=[-d[1],d[0]];return {d,m,c:m[0]*a[0]+m[1]*a[1]};});
 const nd=p.map(q=>[q[0],q[1],0]),arcs=[],arc=(a,b,f,g)=>{if(a!==b)arcs.push([a,b,f,g]);};
 const vx=(el,er,node)=>{const a=E[el].m,b=E[er].m,D=a[0]*b[1]-a[1]*b[0],n=nd[node];return {el,er,node,x:n[0],z:n[1],t:n[2],v:Math.abs(D)<1e-9?a.slice():[(b[1]-a[1])/D,(a[0]-b[0])/D],rx:E[el].d[0]*E[er].d[1]-E[el].d[1]*E[er].d[0]<-1e-6};},at=(v,t)=>[v.x+(t-v.t)*v.v[0],v.z+(t-v.t)*v.v[1]];
 const st=[{l:p.map((_,i)=>vx((i+N-1)%N,i,i)),t:0}];let it=0;
 while(st.length){const S=st.pop(),l=S.l,n=l.length;if(it++>40*N)return null;if(n<2)continue;if(n===2){arc(l[0].node,l[1].node,l[0].el,l[0].er);continue;}
  let bt=1e9,ev=null;for(let j=0;j<n;j++){const a=l[j],b=l[(j+1)%n],d=E[a.er].d,A=at(a,0),B=at(b,0),g0=(B[0]-A[0])*d[0]+(B[1]-A[1])*d[1],g1=(b.v[0]-a.v[0])*d[0]+(b.v[1]-a.v[1])*d[1];if(g1<-1e-12){const t=Math.max(S.t,-g0/g1);if(t<bt){bt=t;ev=[0,j];}}}
  for(let k=0;k<n;k++){const v=l[k];if(!v.rx)continue;for(let j=0;j<n;j++){const a=l[j],b=l[(j+1)%n],e=E[a.er];if(a===v||b===v)continue;const q=e.m[0]*v.v[0]+e.m[1]*v.v[1];if(1-q<1e-9)continue;const V=at(v,0),t=(e.m[0]*V[0]+e.m[1]*V[1]-e.c)/(1-q);if(t<S.t-1e-7||t>=bt)continue;const X=at(v,t),A=at(a,t),B=at(b,t),s=X[0]*e.d[0]+X[1]*e.d[1];if(s<A[0]*e.d[0]+A[1]*e.d[1]-1e-6||s>B[0]*e.d[0]+B[1]*e.d[1]+1e-6)continue;bt=t;ev=[1,k,j];}}
  if(!ev||!isFinite(bt))return null;const id=nd.length;
  if(ev[0]===0){const a=l[ev[1]],b=l[(ev[1]+1)%n],A=at(a,bt),B=at(b,bt);nd.push([(A[0]+B[0])/2,(A[1]+B[1])/2,bt]);arc(a.node,id,a.el,a.er);arc(b.node,id,b.el,b.er);const r=[];for(let q=2;q<n;q++)r.push(l[(ev[1]+q)%n]);r.push(vx(a.el,b.er,id));st.push({l:r,t:bt});}
  else{const v=l[ev[1]],j=ev[2],X=at(v,bt),e=l[j].er;nd.push([X[0],X[1],bt]);arc(v.node,id,v.el,v.er);const r1=[],r2=[];for(let q=(j+1)%n;q!==ev[1];q=(q+1)%n)r1.push(l[q]);r1.push(vx(v.el,e,id));for(let q=(ev[1]+1)%n;;q=(q+1)%n){r2.push(l[q]);if(q===j)break;}r2.push(vx(e,v.er,id));st.push({l:r1,t:bt},{l:r2,t:bt});}}
 const F=[];let sum=0;for(let i=0;i<N;i++){const my=arcs.filter(a=>a[2]===i||a[3]===i),f=[i,(i+1)%N];let c=(i+1)%N;while(c!==i){const k=my.findIndex(a=>a[0]===c||a[1]===c);if(k<0)return null;const a=my.splice(k,1)[0];c=a[0]===c?a[1]:a[0];if(c!==i)f.push(c);}F.push(f);sum+=Math.abs(area(f.map(q=>nd[q])));}
 return Math.abs(sum-area(p))<.01*area(p)+.2?{nd,F,E}:null;}
/* tető bármilyen alaprajzra: a rövid végeken oromfal, máshol kontyolt */
function roof(g,p,y,sl,o={}){const ov=o.ov??.5,O=off(p,ov),S=(Math.abs(area(O))>area(p)&&skeleton(O))||null;if(!S){flatRoof(g,p,y,.4);return y+.05;}const {nd,F,E}=S,N=p.length,mx=Math.max(...nd.map(n=>n[2]));sl=Math.min(sl,(o.max||9)/mx);const yb=y-ov*sl,gab={};
 if(!o.hip)for(let i=0;i<N;i++){const f=F[i];if(f.length!==3)continue;const L=frame(O,i).L,k=f[2],T=nd[k];if(L>(o.gw||16))continue;let R=null;for(let j=0;j<N;j++){if(j===i)continue;const q=F[j],u=q.indexOf(k);if(u<0)continue;for(const w of [q[(u+1)%q.length],q[(u+q.length-1)%q.length]])if(w!==i&&w!==(i+1)%N&&w>=N&&w!==k)R=nd[w];}if(!R)continue;const dx=T[0]-R[0],dz=T[1]-R[1],l=Math.hypot(dx,dz),m=E[i].m,c=-(dx*m[0]+dz*m[1])/l;if(l<.25||c<.93||Math.abs(T[2]-R[2])/l>.2)continue;const s=(m[0]*T[0]+m[1]*T[1]-E[i].c)/c;gab[i]=[T[0]+dx/l*s,T[1]+dz/l*s,T[2]+(T[2]-R[2])/l*s];gab[i].k=k;}
 const pos=k=>{for(const i in gab)if(gab[i].k===k)return gab[i];return nd[k];},th=.17,row=.62/Math.hypot(1,sl),M=o.mat||'roof';g.M=null;
 F.forEach((f,i)=>{const m=E[i].m,q=f.map(pos).map(n=>[n[0],n[1]]);if(gab[i]){const [A,B_,T]=f.map(pos),V=(n,d)=>[n[0],yb+n[2]*sl+d,n[1]];g.m('trim');for(const [a,b] of [[B_,T],[T,A]])g.quad(V(b,0),V(a,0),V(a,th),V(b,th)),g.quad(V(a,0),V(b,0),V(b,th),V(a,th));
    g.m('wall');const w=frame(p,i),mid_=gab[i],Y=yb+mid_[2]*sl,a=p[i],b=p[(i+1)%N],u=(mid_[0]-w.o[0])*w.d[0]+(mid_[1]-w.o[2])*w.d[1],r=Y-y;g.M={...w,o:[w.o[0],y,w.o[2]]};g.tri([0,0,0],[w.L,0,0],[u,r,0]);g.M=null;return;}
   const D=z=>m[0]*z[0]+m[1]*z[1]-E[i].c,top=Math.max(...q.map(D)),n=o.smooth||g.L>1?1:Math.max(1,Math.round(top/row)),h=top/n;g.m(M);for(let k=0;k<n;k++){const s=k*h,e=s+h,c=clip(clip(q,m[0],m[1],E[i].c+s),-m[0],-m[1],-(E[i].c+e));if(c.length<3)continue;cap(g,c,0,z=>yb+D(z)*sl+th-(n>1?Math.min(.06,h*sl*.5)*(D(z)-s)/h:0));if(k)c.forEach((a,t)=>{const b=c[(t+1)%c.length];if(Math.abs(D(a)-s)<1e-4&&Math.abs(D(b)-s)<1e-4){const Y=yb+s*sl+th;g.quad([b[0],Y-.07,b[1]],[a[0],Y-.07,a[1]],[a[0],Y,a[1]],[b[0],Y,b[1]]);}});}
   g.m('trim');const a=q[0],b=q[1];g.quad([b[0],yb,b[1]],[a[0],yb,a[1]],[a[0],yb+th,a[1]],[b[0],yb+th,b[1]]);const u=q;if(g.L<2)for(const t of THREE.ShapeUtils.triangulateShape(u.map(z=>new THREE.Vector2(z[0],z[1])),[])){let [A,B_,C]=t.map(j=>[u[j][0],yb+D(u[j])*sl,u[j][1]]);if((B_[2]-A[2])*(C[0]-A[0])-(B_[0]-A[0])*(C[2]-A[2])>0)[B_,C]=[C,B_];g.tri(A,B_,C);}});
 return {top:yb+mx*sl,at:(x,z)=>{let b=null;F.forEach((f,i)=>{if(!gab[i]&&inP(f.map(pos),x,z))b=yb+(E[i].m[0]*x+E[i].m[1]*z-E[i].c)*sl;});return b;}};}
gables=(g,p,F,y,sl,o={})=>roof(g,p,y,sl,{ov:.5,max:o.max||(o.plain?11:4.5)});
/* belső pont a tetőre: rács az alaprajzon, a széltől távol */
function spots(p,F,step,mar=1.6){const f=frame(p,F),I=off(p,-mar),c=mid(p),out=[];for(let v=-60;v<=60;v+=step)for(let u=-60;u<=60;u+=step){const x=c[0]+f.d[0]*u+f.n[0]*v,z=c[1]+f.d[1]*u+f.n[1]*v;if(area(I)>1&&inP(I,x,z)&&inP(p,x,z))out.push([u,v,x,z]);}return out;}
const on=(g,p,F,y,s,fn)=>{const f=frame(p,F);g.M={o:[s[2],y,s[3]],d:f.d,n:f.n,s:1};fn(g);g.M=null;};
function stack(g,p,F,x,z,y0,y1){const f=frame(p,F);g.M={o:[x,0,z],d:f.d,n:f.n,s:1};g.m('wall');g.b(-.38,y0,-.32,.38,y1,.32,.03);g.m('trim');g.b(-.48,y1-.1,-.42,.48,y1+.12,.42,.04);g.m('metal');for(const s of [-.17,.17])disc(g,s,y1+.12,0,.11,.28,8);g.M=null;}
function sign(g,F,x,y,z,s,maxw,size){if(SG.length&&/SHOP|RESTAURANT/.test(s))return;text(g,s,shift(F,x,y,z+.1),size,.1,maxw);g.M=null;}
// kútsziget két kútoszloppal; H: a tartóoszlop magassága
function island(g,M,H){const x=0;g.M=M;g.m('base');g.b(x-2.4,-.4,-.75,x+2.4,.2,.75,.06);g.m('trim');if(H)g.b(x-.24,.2,-.24,x+.24,H,.24,.04);g.b(x-.34,.2,-.34,x+.34,.75,.34,.04);
    for(const s of [-1.45,1.45]){const X=x+s;g.m('metal');g.b(X-.5,.2,-.3,X+.5,1.15,.3,.05);g.b(X-.42,1.15,-.2,X+.42,1.5,.2,.02);g.b(X-.5,1.5,-.28,X+.5,2.15,.28,.05);for(const z of [-1,1]){const q=(a,b)=>z>0?[a,b]:[-b,-a],[z0,z1]=q(.27,.31);g.m('acc');g.b(X-.38,1.68,z0,X+.38,2.02,z1,.01);const [a0,a1]=q(.3,.42);g.m('door');for(const k of [-.28,0,.28])g.b(X+k-.05,.72,a0,X+k+.05,1.05,a1,.02);for(const k of [-.28,0,.28]){let pr=null;for(let t=0;t<=6;t++){const u=t/6,P=[X+k+.06*Math.sin(u*3.14),.78-.42*Math.sin(u*3.14)+u*.42,z*(.4+.12*Math.sin(u*3.14))];if(pr)K.beam(g,pr,P,.018,WH);pr=P;}}}}
    g.m('metal');for(const s of [-2.2,2.2])disc(g,x+s,.2,0,.09,.8,8);}
function awning(g,x0,x1,y,dp=1.1,dr=.55){if(RM<dp+.15||byS(g,y,2,4.8,(x1-x0)/2))return;g.m('acc');const n=g.L>1?1:Math.max(2,Math.round((x1-x0)/.4));for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n,e=i%2*.03;if(DET&&g.L<2)g.m(i%2?'trim':'door');g.quad([a,y-dr+e,dp],[b,y-dr+e,dp],[b,y+e,.03],[a,y+e,.03]);g.quad([b,y-dr-.04,dp],[a,y-dr-.04,dp],[a,y-.04,.03],[b,y-.04,.03]);g.b(a+.01,y-dr-.24+e,dp-.03,b-.01,y-dr+e,dp+.02,.008);}for(const x of [x0,x1]){g.tri([x,y-dr,dp],[x,y,.03],[x,y-dr,.03]);g.tri([x,y,.03],[x,y-dr,dp],[x,y-dr,.03]);}}
function column(g,x,y0,y1,z,r=.28){g.m('trim');g.b(x-r*1.4,y0,z-r*1.4,x+r*1.4,y0+.22,z+r*1.4,.04);disc(g,x,y0+.22,z,r,y1-y0-.44,14,r*.86);g.b(x-r*1.4,y1-.22,z-r*1.4,x+r*1.4,y1,z+r*1.4,.04);}
function portico(g,F,x,w,H,dp,n,o={}){dp=Math.max(.4,Math.min(dp,RM-1.2));const sd=Math.max(.05,Math.min(.35,(RM-dp-.45)/2));g.M=shift(F,x,0);const b=o.base??.5;g.m('base');for(let k=0;k<3;k++)g.b(-w/2-.5-.0+k*0,-.05,0,w/2+.5,b*(3-k)/3,dp+Math.min(.35,sd+.1)+k*sd,.03);for(let i=0;i<n;i++)column(g,-w/2+.35+(w-.7)*i/(n-1),b,H,dp-.35,o.r||.3);g.m('trim');g.b(-w/2-.15,H,0,w/2+.15,H+.65,dp+.1,.05);const y=H+.65;if(o.ped){const r=w*.17;g.b(-w/2-.4,y,0,w/2+.4,y+.18,dp+.35,.05);const Y=y+.18;g.m('wall');g.tri([-w/2,Y,dp],[w/2,Y,dp],[0,Y+r,dp]);g.m('roof');const e=w/2+.55,q=r*e/(w/2);for(const s of [-1,1]){const A=[s*e,Y,dp+.35],B_=[0,Y+q,dp+.35],C=[0,Y+q,-.1],D=[s*e,Y,-.1],up=v=>[v[0],v[1]+.22,v[2]];s>0?g.quad(up(A),up(D),up(C),up(B_)):g.quad(up(D),up(A),up(B_),up(C));s>0?g.quad(A,up(A),up(B_),B_):g.quad(up(A),A,B_,up(B_));s>0?g.quad(D,up(D),up(A),A):g.quad(A,up(A),up(D),D);s>0?g.quad(D,A,B_,C):g.quad(A,D,C,B_);}}else{g.m('trim');g.b(-w/2-.3,y,0,w/2+.3,y+.22,dp+.25,.05);}g.M=null;}
const PD=dp=>Math.max(.4,Math.min(dp,RM-1.2));
function flag(g,x,y,z,H=5){g.m('metal');disc(g,x,y,z,.16,.12,8);disc(g,x,y,z,.045,H,8,.03);g.m('acc');g.b(x+.04,y+H-.95,z-.015,x+1.5,y+H-.1,z+.015,0);}
function crenel(g,p,y,o={}){const t=o.t||.45;g.m('trim');band(g,p,-t,.22,y-.3,y+.55,{c:.05});g.m('wall');p.forEach((_,i)=>{const F=frame(p,i),n=Math.max(1,Math.round(F.L/1.7));g.M=F;for(let k=0;k<n;k++){const x=F.L*(k+.5)/n;g.b(x-.42,y+.5,-t,x+.42,y+1.3,.2,.04);}});g.M=null;}
const poly=(x,z,r,n)=>[...Array(n)].map((_,i)=>[x+Math.cos(i/n*6.2832)*r,z+Math.sin(i/n*6.2832)*r]);
/* tető sávokból: Y(u) magasság a homlokzat iránya mentén (donga, hullám) */
function strips(g,p,F,y,k,Y){const f=frame(p,F),U=f.d,s=p.map(q=>q[0]*U[0]+q[1]*U[1]),a=Math.min(...s),b=Math.max(...s),w=(b-a)/k,H=t=>y+Y(Math.max(0,Math.min(1,t)));for(let j=0;j<k;j++){const u0=a+j*w,q=clip(clip(p,U[0],U[1],u0),-U[0],-U[1],-u0-w);if(q.length<3)continue;const T=z=>(z[0]*U[0]+z[1]*U[1]-a)/(b-a),h=z=>H(T(z));g.M=null;g.m('roof');cap(g,q,0,h);q.forEach((A,t)=>{const B_=q[(t+1)%q.length],ta=T(A),tb=T(B_);if(Math.abs(ta-tb)<1e-5&&ta>1e-4&&ta<1-1e-4)return;g.m('wall');g.quad([B_[0],y-.05,B_[1]],[A[0],y-.05,A[1]],[A[0],h(A),A[1]],[B_[0],h(B_),B_[1]]);g.m('trim');const L=Math.hypot(A[0]-B_[0],A[1]-B_[1]);if(L>.05)K.beam(g,[A[0],h(A),A[1]],[B_[0],h(B_),B_[1]],.16,WH,.12);});}}
/* közös épületváz: szintek, nyílások, sávok, lapos vagy magas tető */
function std(g,p,h,F,o){const y0=o.y0??.4,fh=h-y0,g0=o.gh&&fh>o.gh+2.2?o.gh:0,fl=g0?[g0,...Array(Math.max(1,Math.round((fh-g0)/(o.fh||3)))).fill(0).map((_,i,a)=>(fh-g0)/a.length)]:lv(h,y0,o.fh||3);const cut=walls(g,p,y0,fl,o.bay||3.3,c=>{const mn=c.i===F;return o.cell({...c,mn,d:mn&&c.m===c.n>>1,last:c.n-1});});plinth(g,p,y0,cut,o.pl||.1);if(o.bands!==0){g.m('trim');let y=y0;fl.forEach((q,f)=>{if(f)band(g,p,0,o.bo||.1,y-.12,y+.12);y+=q;});}let r=null;if(o.pitch)r=roof(g,p,h,o.pitch,o.ro||{});else flatRoof(g,p,h,o.par??.55);
 const f=frame(p,F),n=Math.max(1,Math.round(f.L/(typeof o.bay==='number'?o.bay:3.3)));return {y0,fl,f,r,dx:f.L/n*((n>>1)+.5),cw:f.L/n,n,top:f1=>y0+fl.slice(0,f1).reduce((a,b)=>a+b,0)};}
const door=(k='door',w=1.1,y1=2.2,o={})=>({x:0,w,y0:0,y1,k,t:.15,...o}),fixw=(w,y0,y1,o={})=>({x:0,w,y0,y1,k:'fix',t:.1,...o});
const ribs=(g,cw,y0,y1,s=.4,skip=()=>0,z=.05)=>{g.m('wall');const k=Math.max(1,Math.round(cw/s));for(let j=0;j<k;j++){const x=-cw/2+cw*(j+.5)/k;if(!skip(x))g.b(x-s*.19,y0,0,x+s*.19,y1,z,.015);}};
const frontOf=p=>{let L=0,U=[1,0];p.forEach((_,i)=>{const f=frame(p,i);if(f.L>L){L=f.L;U=f.d;}});const s=p.map(q=>q[0]*U[0]+q[1]*U[1]),mn=Math.min(...s),mx=Math.max(...s);let b=0,k=longest(p);p.forEach((q,i)=>{const f=frame(p,i),c=Math.abs(f.n[0]*U[0]+f.n[1]*U[1]),e=(s[i]+s[(i+1)%p.length])/2,z=Math.min(e-mn,mx-e);const v=c*Math.min(f.L,12)-z*.8;if(f.L>3.5&&c>.8&&v>b){b=v;k=i;}});return k;};
Object.assign(T,{
 semi(g,p,h,F){let k=0;const s=std(g,p,h,F,{pitch:.62,ro:{max:4.5},pl:.12,bands:h>4.5?1:0,bay:(i,L)=>i===F?L/Math.max(4,2*Math.round(L/6)):3.2,cell:c=>{const q=c.mn&&c.f===0&&(c.m===(c.n>>1)-1||c.m===c.n>>1);return q?{ops:[door()],add:g=>{steps(g,-.8,.8,.9,2,.45);canopy(g,-.85,.85,2.5,.9);}}:{ops:[win(0,1.25,.85,2.1,{t:.14})]};}});g.M=shift(s.f,s.f.L/2,0);g.m('trim');g.b(-.14,-.05,0,.14,h-.15,.12,.03);g.M=null;if(s.r&&s.r.at)for(const u of [-1,1]){const c=mid(p),x=c[0]+s.f.d[0]*u*s.f.L*.24-s.f.n[0]*.9,z=c[1]+s.f.d[1]*u*s.f.L*.24-s.f.n[1]*.9,y=s.r.at(x,z);if(y)stack(g,p,F,x,z,y-.4,s.r.top+.7);}},
 terrace(g,p,h,F){const U=5.6;const s=std(g,p,h,F,{pitch:.6,ro:{max:4.2},bay:(i,L)=>i===F?L/(2*Math.max(1,Math.round(L/U))):3.2,cell:c=>{const st=c.mn&&c.m%2===0,ad=g=>{if(st){g.m('trim');g.b(-c.cw/2-.13,-.05,0,-c.cw/2+.13,c.h+.02-(c.top?.35:0),.16,.03);}};return c.mn&&c.f===0&&c.m%2?{ops:[door('door',1,2.15)],add:g=>{ad(g);steps(g,-.75,.75,.85,2,.45);canopy(g,-.8,.8,2.4,.8);}}:{ops:[c.mn&&c.f===0?win(0,1.7,.7,2.25,{n:3}):win(0,1.1,.85,2.2)],add:ad};}});if(s.r&&s.r.at){const n=Math.max(1,Math.round(s.f.L/U));for(let k=0;k<=n;k++){const u=Math.min(s.f.L-.7,Math.max(.7,s.f.L*k/n));for(const d of [3.5]){const x=s.f.o[0]+s.f.d[0]*u-s.f.n[0]*d,z=s.f.o[2]+s.f.d[1]*u-s.f.n[1]*d,y=s.r.at(x,z);if(y)stack(g,p,F,x,z,y-.4,Math.max(y+1.2,s.r.top+.5));}}}},
 dormitory(g,p,h,F){const s=std(g,p,h,F,{bay:2.6,cell:c=>{if(c.mn&&(c.m===c.n>>1))return c.f?{ops:[fixw(1.7,0,c.h-(c.top?.5:0),{n:2,t:0,tr:.5})],add:pil(c)}:{ops:[door('gdoor',1.8,2.4)],add:g=>{pil(c)(g);canopy(g,-1.6,1.6,2.75,1.8,1);steps(g,-1.4,1.4,1.5,3,.45);}};return {ops:[{x:0,w:1.25,y0:c.f?.1:.85,y1:2.35,k:'patio',t:.09,sill:0}],add:g=>{if(c.f)rail(g,-.75,.75,.1,.12,{gap:.14,h:.95});}};}});function pil(c){return g=>{g.m('trim');for(const q of [-1,1])g.b(q*(c.cw/2-.1)-.13,-.02,0,q*(c.cw/2-.1)+.13,c.h+.02,.22,.03);};}sign(g,s.f,s.dx,3.5,.2,'DORMITORY',s.f.L*.5,.55);onRoof(g,p,F,h+.05,[['hut',0,0],['vent',-3.4,1],['vent',-4,1]]);},
 cabin(g,p,h,F){const s=std(g,p,h,F,{pitch:.85,ro:{max:5,ov:.65},bands:0,y0:.35,bay:3,cell:c=>c.d&&c.f===0?{ops:[door('door',1,2.05)],add:g=>{g.m('door');}}:{ops:[win(0,1,.8,1.95,{t:.12})],add:g=>{g.m('door');for(const q of [-1,1]){g.b(q*.86-.22,.72,.01,q*.86+.22,2.03,.09,.02);for(const y of [.95,1.7])g.b(q*.86-.2,y,.09,q*.86+.2,y+.1,.12,.01);}}}});
   const f=s.f;g.m('wall');p.forEach((_,i)=>{const w=frame(p,i),N=Math.max(1,Math.round(w.L/3)),cw=w.L/N;for(let y=.5;y<h-.2;y+=.27)for(let m=0;m<N;m++){const dr=i===F&&m===N>>1,half=cw<1.5?0:dr?(y<2.55?.68:0):(y>.85&&y<2.55?1.12:0);g.M=shift(w,cw*(m+.5),0);if(half){if(cw/2>half){g.b(-cw/2-(m?0:.16),y,0,-half,y+.24,.1,.06);g.b(half,y,0,cw/2+(m===N-1?.16:0),y+.24,.1,.06);}}else g.b(-cw/2-(m?0:.16),y,0,cw/2+(m===N-1?.16:0),y+.24,.1,.06);}});
   if(RM>2){g.M=shift(f,s.dx,0);g.m('base');g.b(-1.9,-.05,0,1.9,.33,1.7,.04);g.m('trim');for(const x of [-1.7,1.7])g.b(x-.09,.33,1.45,x+.09,2.5,1.63,.03);g.b(-1.95,2.45,0,1.95,2.62,1.85,.04);rail(g,-1.65,-.7,.33,1.54,{h:.9});rail(g,.7,1.65,.33,1.54,{h:.9});g.M=null;}if(s.r&&s.r.at){const c=mid(p),x=c[0]+f.d[0]*1.6-f.n[0]*.8,z=c[1]+f.d[1]*1.6-f.n[1]*.8,y=s.r.at(x,z);if(y)stack(g,p,F,x,z,y-.4,s.r.top+.6);}},
 residential(g,p,h,F){const s=std(g,p,h,F,{pitch:.5,ro:{max:4.5},bay:3.2,cell:c=>c.d&&c.f===0?{ops:[door('gdoor',1.6,2.3)],add:g=>{canopy(g,-1.2,1.2,2.55,1.1);steps(g,-1.1,1.1,1.1,3,.45);lampW(g,1.2,1.8);}}:c.d?{ops:[fixw(1.5,.6,c.h-.6,{n:2})]}:{ops:[win(0,1.35,.9,2.3)]}});if(s.r&&s.r.at)for(const [u,v] of [[-3,-.8],[3.2,.8]]){const c=mid(p),x=c[0]+s.f.d[0]*u+s.f.n[0]*v,z=c[1]+s.f.d[1]*u+s.f.n[1]*v,y=s.r.at(x,z);if(y)stack(g,p,F,x,z,y-.4,Math.max(y+1,s.r.top+.4));}},
 mall(g,p,h,F){const f=frame(p,F),pw=Math.min(f.L*.34,14),s=std(g,p,h,F,{y0:.2,fh:5,bay:5,bands:0,par:.8,cell:c=>{const x=(c.m+.5)*c.cw-c.L/2;if(c.mn&&Math.abs(x)<pw/2+c.cw*.3)return {ops:[c.f===0&&c.d?door('gdoor',c.cw-.4,Math.min(3.2,c.h-.4),{n:4,t:0}):fixw(c.cw-.25,.1,c.h-.15,{n:3,tr:.6,t:0,sill:0})]};if(c.f===0&&c.m%2===0&&c.mn)return {ops:[fixw(c.cw-.8,.4,3,{n:3,t:.12,sill:0})]};return {ops:[],add:g=>{g.m('trim');const a=c.cw/2-.12,b=c.h-.15;closed(g,R(0,2*a-.24,.27,b-.12),R(0,2*a,.15,b),0,.07,.02);if(c.f&&c.mn){g.m('acc');g.b(-1.2,.8,.03,1.2,b-.7,.16,.03);}}};}});
   g.M=shift(f,s.dx,0);const w=pw/2+.6;g.m('trim');for(const q of [-1,1])g.b(q*w-.45,-.05,-.6,q*w+.45,h+1.3,1.9,.08);g.b(-w-.45,h-1,-.6,w+.45,h+1.6,2.1,.1);g.b(-w,3.5,0,w,3.75,1.8,.05);text(g,'MALL',shift(f,s.dx,h-.45,2.1),Math.min(1.5,pw/4.2),.25);const c=mid(p),r=Math.min(5,Math.sqrt(area(p))*.16),I=off(p,-2);if(inP(I,c[0]+r,c[1])&&inP(I,c[0]-r,c[1])&&inP(I,c[0],c[1]+r)&&inP(I,c[0],c[1]-r)){const q=poly(c[0],c[1],r,12);g.m('trim');band(g,q,-.3,.1,h,h+1);g.m('glass');q.forEach((a,i)=>{const b=q[(i+1)%12];g.M=null;g.tri([b[0],h+1,b[1]],[a[0],h+1,a[1]],[c[0],h+1+r*.55,c[1]]);g.m('frame');K.beam(g,[a[0],h+1,a[1]],[c[0],h+1.05+r*.55,c[1]],.07,WH);g.m('glass');});}onRoof(g,p,F,h+.05,[['hut',-f.L*.3,3]]);},
 market(g,p,h,F){const s=std(g,p,h,F,{y0:.3,fh:99,bay:4,pitch:.42,ro:{max:4,gw:26},cell:c=>({ops:[c.d?{x:0,w:2.6,y0:0,y1:c.h-.7,k:'gdoor',arch:1,t:.2}:{x:0,w:2.5,y0:.8,y1:c.h-.7,k:'grid',arch:1,n:4,r:4,t:.18}],add:g=>{g.m('trim');g.b(-c.cw/2-.2,-.05,0,-c.cw/2+.2,c.h-.2,.22,.03);}})});if(s.r&&s.r.top){const I=spots(p,F,2.4,Math.min(4,Math.sqrt(area(p))*.24)).filter(q=>{const y=s.r.at&&s.r.at(q[2],q[3]);return y&&y>s.r.top-1.1;});for(const q of I)on(g,p,F,0,q,g=>{g.m('trim');g.b(-1.25,s.r.top-1,-1.25,1.25,s.r.top+.8,1.25,.03);g.m('frame');for(const z of [-1,1])for(let k=0;k<4;k++)g.b(-1.05+k*.55,s.r.top+.15,z>0?1.25:-1.3,-.6+k*.55,s.r.top+.65,z>0?1.3:-1.25,.01);g.m('flat');g.b(-1.3,s.r.top+.8,-1.6,1.3,s.r.top+1,1.6,.05);});}sign(g,s.f,s.dx,h-.55,.3,'MARKET',s.f.L*.6,.8);},
 food(g,p,h,F){const s=std(g,p,h,F,{y0:.25,gh:3.6,bay:3.4,cell:c=>c.f===0&&(c.mn||c.L>8)?{ops:[c.d?door('gdoor',1.7,2.6,{tr:.8}):fixw(c.cw-.8,.55,2.6,{n:3,tr:.75})],add:g=>awning(g,-c.cw/2+.2,c.cw/2-.2,3.15,1.15)}:{ops:[win(0,1.3,.85,2.3)]}});sign(g,s.f,s.dx,3.25,.14,'RESTAURANT',s.f.L*.7,.42);
   const qa=spots(p,F,3.1,1.7),q=qa.filter((_,i)=>i%Math.max(1,Math.ceil(qa.length/9))===0);q.forEach((z,i)=>on(g,p,F,h+.05,z,g=>{if(i===q.length-1)return;g.m('metal');disc(g,0,0,0,.28,.08,10);disc(g,0,0,0,.04,2.5,8);disc(g,0,.72,0,.55,.06,14);g.m('acc');disc(g,0,2.1,0,1.25,.5,8,.05);g.m('trim');for(const a of [0,2.09,4.19]){const x=Math.cos(a)*.85,v=Math.sin(a)*.85;g.b(x-.2,.42,v-.2,x+.2,.48,v+.2,.02);g.b(x-.16,0,v-.16,x+.16,.42,v+.16,0);}}));},
 hotel(g,p,h,F){const s=std(g,p,h,F,{y0:.35,gh:4,fh:3.1,bay:3.1,cell:c=>c.f===0?(c.d?{ops:[door('gdoor',2.2,2.9,{n:3,tr:.8})],add:g=>{canopy(g,-2.4,2.4,3.3,2.4,1);steps(g,-2,2,1.4,2,.4);}}:{ops:[fixw(c.cw-.7,.4,3.1,{n:2,tr:.75})]}):{ops:[{x:0,w:1.5,y0:.1,y1:2.45,k:'patio',t:.13,sill:0}],add:g=>{rail(g,-.95,.95,.12,.42,{gap:.15});g.m('trim');g.b(-1.05,-.02,0,1.05,.12,.5,.03);g.b(-.95,2.62,0,.95,2.76,.32,.03);}}});g.m('trim');band(g,p,-.1,.4,h-.18,h+.1,{c:.05});const k=Math.min(2,s.f.L/6);g.M=shift(s.f,s.f.L/2,0,-.8);g.m('metal');for(let i=0;i<5;i++)g.b((i-2)*k*.75-.05,h,-.05,(i-2)*k*.75+.05,h+1.2+k,.05,0);g.b(-k*1.9,h+1,-.05,k*1.9,h+1.12,.05,0);text(g,'HOTEL',shift(s.f,s.f.L/2,h+1.1,-.75),k,.22);onRoof(g,p,F,h+.05,[['hut',0,-2],['vent',-3,-2]]);},
 bank(g,p,h,F){const s=std(g,p,h,F,{y0:.6,gh:4.2,bay:3,pl:.2,cell:c=>c.d&&c.f===0?{ops:[door('gdoor',1.9,3,{tr:.8,t:.22})]}:{ops:[c.f===0?{x:0,w:1.35,y0:.8,y1:3.3,k:'grid',n:3,r:5,t:.18}:win(0,1.2,.8,2.4,{t:.16})],add:g=>{if(c.f===0){g.m('base');for(const y of [.05,.75,1.45,2.15,2.85,3.55])for(const q of [-1,1])g.b(q*(c.cw/2-.18)-.18,y,0,q*(c.cw/2-.18)+.18,y+.62,.1,.03);}}}});const w=Math.min(s.f.L*.6,7.5),H=Math.min(4.6,h-.9);portico(g,s.f,s.dx,w,H,2.1,4,{base:.6,ped:1});text(g,'BANK',shift(s.f,s.dx,H+.1,PD(2.1)+.1),.46,.09);g.M=null;onRoof(g,p,F,h+.05,[]);},
 kiosk(g,p,h,F){const s=std(g,p,h,F,{y0:.12,fh:99,bay:2.6,bands:0,par:.35,cell:c=>c.mn&&(c.n===1||c.m!==c.n-1)?{ops:[fixw(c.cw-.5,1,2.15,{n:2,t:.08,sill:0})],add:g=>{g.m('trim');g.b(-c.cw/2+.12,.86,0,c.cw/2-.12,.95,.42,.03);awning(g,-c.cw/2+.1,c.cw/2-.1,Math.min(c.h-.1,2.65),.9,.35);}}:c.m===0?{ops:[door('door',.85,2.05,{t:.08})]}:{ops:[fixw(1.2,1.1,2,{n:1,t:.08})]}});sign(g,s.f,s.f.L/2,h+.02,.16,'KIOSK',s.f.L*.7,.4);onRoof(g,p,F,h+.05,[]);},
 shop(g,p,h,F){const s=std(g,p,h,F,{y0:.2,gh:3.7,bay:3.6,cell:c=>c.f===0&&c.mn?{ops:[c.d?door('gdoor',1.7,2.7,{tr:.8}):fixw(c.cw-.55,.4,2.7,{n:2,tr:.78,sill:0})],add:g=>{if(!c.d)awning(g,-c.cw/2+.2,c.cw/2-.2,3.02,.95,.4);}}:{ops:[c.f===0&&c.L<6?win(0,1,1.2,2.3):win(0,1.3,.85,2.3)]}});const f=s.f;g.M=shift(f,f.L/2,0);g.m('acc');const y=Math.min(3.12,h-.5);g.b(-f.L/2+.15,y,0,f.L/2-.15,y+.72,.28,.04);sign(g,f,s.dx,y+.16,.28,'SHOP',f.L*.6,.5,0);onRoof(g,p,F,h+.05,[['vent',0,0]]);},
 commercial(g,p,h,F){const s=std(g,p,h,F,{y0:.25,gh:3.9,fh:3.3,bay:3.8,bo:.16,cell:c=>c.f===0?{ops:[c.d?door('gdoor',2,2.9,{n:2,tr:.8}):fixw(c.cw-.5,.35,2.9,{n:2,tr:.78,sill:0})],add:g=>{g.m('trim');g.b(-c.cw/2-.16,-.05,0,-c.cw/2+.16,c.h,.24,.03);if(c.d)canopy(g,-1.7,1.7,3.15,1.5);}}:{ops:[fixw(c.cw-.3,.95,2.6,{n:3,t:.08})]}});onRoof(g,p,F,h+.05,[['hut',-2,0],['vent',3,-1.4]]);},
 factory(g,p,h,F){const GZ=RM>2.4?1.1:.15,f=frame(p,F),of=Math.min(f.L*.34,13),G_=Math.min(4.6,h-1.6);const s=std(g,p,h,F,{y0:.35,fh:99,bay:5,bands:0,par:.75,pl:.14,cell:c=>{const x=c.m*c.cw,o1=c.mn&&x+c.cw<=of+1,ln=(g,a,b)=>{g.m('wall');for(let y=1;y<c.h-.4;y+=.95){for(const [u,v] of a&&y<b?[[-c.cw/2,-a],[a,c.cw/2]]:[[-c.cw/2,c.cw/2]])if(v-u>.1)g.b(u+.012,y,0,v-.012,y+.9,.06,.025);}};
    if(o1)return {};if(c.mn&&(c.last-c.m)%2===0&&c.m!==0)return {ops:[{x:0,w:3.6,y0:0,y1:G_,k:'sect',pan:0,t:.2}],add:g=>{ln(g,2.05,G_+.3);canopy(g,-2.3,2.3,G_+.25,1.5);g.m('metal');if(RM>1)for(const q of [-2.3,2.3]){disc(g,q,-.35,.45,.1,1,8);}}};
    return {ops:[fixw(c.cw-.02,c.h-1.95,c.h-1,{n:4,t:0,sill:0,d:.12})],add:g=>{g.m('wall');for(let y=.35;y<c.h-2.1;y+=.95)g.b(-c.cw/2+.012,y,0,c.cw/2-.012,Math.min(y+.9,c.h-2),.06,.025);}};}});
   // üveg irodarész a homlokzat elején, vastag kerettel
   const n=Math.max(1,Math.round(of/2)),w=of/n,H=h+.9,lvN=Math.max(2,Math.round(h/3.4));g.m('wall');for(let l=0;l<lvN;l++)for(let i=0;i<n;i++){const C=shift(f,.6+w*(i+.5),l*h/lvN,GZ),dr=l===0&&i===n>>1;cell(g,C,w,h/lvN,[dr?{x:0,w:w-.16,y0:.02,y1:Math.min(2.6,h/lvN-.2),k:'gdoor',t:0,d:.12}:{x:0,w:w-.1,y0:.1,y1:h/lvN-.12,k:'fix',n:1,tr:.3,t:0,d:.12}]);}g.M=f;g.m('trim');g.b(.15,-.05,-.1,.62,H,GZ+.45,.06);g.b(.6+of-.02,-.05,-.1,.6+of+.45,H,GZ+.45,.06);g.b(.15,h-.35,-.6,of+1.05,H,GZ+.45,.07);g.M=shift(f,.6+w*((n>>1)+.5),0,GZ);canopy(g,-1.5,1.5,2.95,1.3);g.M=null;
   sign(g,f,Math.min(f.L-3,(of+1.4+f.L)/2),h-.35,.2,'FACTORY',(f.L-of)*.55,.95);
   const S=spots(p,F,3.4,2.2),A=S.length;S.forEach((q,i)=>on(g,p,F,h+.05,q,g=>{const col=Math.round(q[0]/3.4),row=Math.round(q[1]/3.4),k=((col%3)+3)%3;if(k===0){g.m('trim');g.b(-1.1,0,-1.72,1.1,.5,1.72,.04);g.m('glass');g.quad([1,.5,1.7],[1,.5,-1.7],[0,1.1,-1.7],[0,1.1,1.7]);g.quad([-1,.5,-1.7],[-1,.5,1.7],[0,1.1,1.7],[0,1.1,-1.7]);g.tri([-1,.5,1.7],[1,.5,1.7],[0,1.1,1.7]);g.tri([1,.5,-1.7],[-1,.5,-1.7],[0,1.1,-1.7]);g.m('frame');for(const z of [-1.1,0,1.1])for(const q of [-1,1])K.beam(g,[q,.52,z],[0,1.12,z],.04,WH);}else if(k===1){if(row%2){g.m('metal');g.b(-.35,.35,-1.75,.35,1,1.75,.05);for(const z of [-1.2,1.2])g.b(-.25,0,z-.08,.25,.36,z+.08,0);}}else if(!g.st&&i>A*.55){g.st=1;for(const z of [-.9,0,.9]){g.m('metal');disc(g,0,0,z,.27,6.2,12);disc(g,0,6,z,.36,.14,12);disc(g,0,.9,z,.33,.1,12);}g.b(-.06,2.9,-.95,.06,3.02,.95,0);}else vent(g,0,0,0);}));},
 farm(g,p,h,F){const s=std(g,p,h,F,{y0:.35,fh:99,bay:3.6,bands:0,pitch:.72,ro:{max:5.5,gw:18},cell:c=>{const dw=Math.min(1.5,c.cw/2-.25),dh=Math.min(3,c.h-.35);return c.d?{ops:[{x:0,w:dw*2,y0:0,y1:dh,k:'door',n:2,t:.16}],add:g=>{g.m('trim');for(const q of [-1,1]){const a=[q*.06,.15,-.1],b=[q*(dw-.08),dh-.12,-.1];K.beam(g,a,b,.06,WH,.05);K.beam(g,[a[0],b[1],-.1],[b[0],a[1],-.1],.06,WH,.05);}ribs(g,c.cw,0,c.h,.3,x=>Math.abs(x)<dw+.28,.04);}}:{ops:[win(0,.9,1.2,2,{t:.1})],add:g=>ribs(g,c.cw,0,c.h,.3,x=>Math.abs(x)<.72,.04)};}});if(s.r&&s.r.at){const c=mid(p),y=s.r.at(c[0],c[1]);if(y){g.M={o:[c[0],0,c[1]],d:s.f.d,n:s.f.n,s:1};g.m('trim');g.b(-.55,y-.6,-.55,.55,s.r.top+1,.55,.03);g.m('metal');for(const z of [1])for(let k=0;k<4;k++)g.b(-.4,s.r.top+.3+k*.15,.55,.4,s.r.top+.4+k*.15,.6,0);g.m('roof');g.b(-.8,s.r.top+1,-.8,.8,s.r.top+1.12,.8,.03);for(let k=0;k<4;k++){const P=[[-.75,.75],[.75,.75],[.75,-.75],[-.75,-.75]],a=P[k],b=P[(k+1)%4];g.tri([a[0],s.r.top+1.12,a[1]],[b[0],s.r.top+1.12,b[1]],[0,s.r.top+1.8,0]);}g.M=null;}}},
 greenhouse(g,p,h,F){const s=std(g,p,h,F,{y0:.4,fh:99,bay:2.4,bands:0,pitch:.5,ro:{max:4,ov:.12,gw:30,smooth:1,mat:'glass'},cell:c=>({ops:[c.d?{x:0,w:c.cw-.2,y0:0,y1:Math.min(2.3,c.h-.12),k:'gdoor',t:0,d:.08}:{x:0,w:c.cw-.12,y0:.06,y1:c.h-.08,k:'grid',n:3,r:3,t:0,d:.08}]})});const R_=s.r;if(R_&&R_.at){g.m('frame');g.M=null;const f=s.f;p.forEach((_,i)=>{const w=frame(p,i),n=Math.max(1,Math.round(w.L/1.2));for(let k=0;k<n;k++){const u=w.L*(k+.5)/n;let pr=null;for(let d=.05;d<40;d+=.4){const x=w.o[0]+w.d[0]*u-w.n[0]*d,z=w.o[2]+w.d[1]*u-w.n[1]*d,y=R_.at(x,z);if(!y||(pr&&y<=pr[1]-.21))break;const q=[x,y+.21,z];if(pr)K.beam(g,pr,q,.05,WH,.08);pr=q;}}});}},
 utility(g,p,h,F){const s=std(g,p,h,F,{y0:.25,fh:99,bay:3,bands:0,par:.3,cell:c=>c.mn?{ops:[{x:0,w:1.7,y0:0,y1:Math.min(2.5,c.h-.35),k:'door',n:2,t:.13}],add:g=>{g.m('metal');for(const q of [-.42,.42])for(let k=0;k<5;k++)g.b(q-.24,1.55+k*.12,-.15,q+.24,1.63+k*.12,-.08,0);if(c.d){g.m('acc');g.tri([-1.32,1.5,.03],[-.98,1.5,.03],[-1.15,1.82,.03]);g.b(-1.36,1.44,0,-.94,1.88,.025,0);}canopy(g,-1.05,1.05,Math.min(2.75,c.h-.12),.6);}}:{ops:[{x:0,w:1.2,y0:c.h-1.1,y1:c.h-.45,k:'louv',t:.1}]}});sign(g,s.f,s.f.L/2,h-.02,.15,'POWER',s.f.L*.5,.34);const q=spots(p,F,1.5,1);q.slice(0,6).forEach((z,i)=>on(g,p,F,h+.05,z,g=>{if(i%2)return vent(g,0,0,0);g.m('metal');disc(g,0,0,0,.2,.25,8);for(let k=0;k<4;k++)disc(g,0,.25+k*.16,0,.17,.08,10,.1);disc(g,0,.85,0,.05,.35,6);}));},
 parking(g,p,h,F){const f=frame(p,F),n=Math.max(1,Math.round(h/3)),fh=h/n,I=off(p,-.45);for(let l=0;l<=n;l++){const y=l*fh;g.m('base');cap(g,off(p,-.05),y+.02);if(l){g.M=null;g.m('trim');for(const t of THREE.ShapeUtils.triangulateShape(p.map(q=>new THREE.Vector2(q[0],q[1])),[])){let [a,b,c]=t.map(i=>[p[i][0],y-.25,p[i][1]]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0)[b,c]=[c,b];g.tri(a,b,c);}band(g,p,-.18,.1,y-.32,y+1);g.m('metal');band(g,p,-.08,.0,y+1.12,y+1.18,{c:.01});}}
   p.forEach((_,i)=>{const w=frame(p,i),m=Math.max(1,Math.round(w.L/5));g.M=w;for(let k=0;k<=m;k++){const x=Math.min(w.L-.35,Math.max(.35,w.L*k/m));g.m('wall');g.b(x-.22,-.05,-.55,x+.22,h-.3,-.1,.04);}for(let k=0;k<m;k++)if(!(i===F&&(k===m>>1))){g.m('trim');const x0=w.L*k/m,x1=w.L*(k+1)/m;g.b(x0,0,-.18,x1,.95,.0,.03);}g.m('metal');if(i!==F)for(let k=0;k<m;k++){if(k%2)continue;const a=w.L*k/m+.3,b=w.L*(k+1)/m-.3;for(let x=a;x<b;x+=.32)g.b(x,1,-.1,x+.09,h-.35,-.02,0);}});
   for(const q of spots(p,F,6,3))on(g,p,F,0,q,g=>{g.m('wall');g.b(-.22,0,-.22,.22,h-.2,.22,.03);});
   const m=Math.max(1,Math.round(f.L/5)),x=f.L/m*((m>>1)+.5);g.M=shift(f,x,0);g.m('acc');g.b(-1.9,2.35,.1,1.9,2.75,.35,.04);g.m('metal');for(const s of [-1.9,1.9]){g.b(s-.13,0,.6,s+.13,1.1,.9,.03);}K.beam(g,[-1.9,1,.75],[1.5,1,.75],.05,WH);sign(g,f,x,2.42,.35,'PARKING',3,.26,0);const S=Math.min(3.4,f.L*.25);g.M=shift(f,S/2+.4,0);g.m('wall');g.b(-S/2,-.05,-3,S/2,h+2.6,.35,.04);g.m('trim');g.b(-S/2-.15,h+2.55,-3.15,S/2+.15,h+2.85,.5,.05);g.m('frame');for(let l=0;l<n;l++)g.b(-S*.3,l*fh+(l?.9:.1),.33,S*.3,l*fh+2.3,.4,.03);text(g,'P',shift(f,S/2+.4,h+.45,.35),1.8,.2);g.M=null;},
 station(g,p,h,F){const s=std(g,p,h,F,{y0:.35,fh:99,bay:4.2,pitch:.4,ro:{max:4,gw:20},cell:c=>({ops:[c.mn&&(c.d||c.m%3===0)?{x:0,w:2.2,y0:0,y1:c.h-.9,k:'gdoor',n:2,arch:1,t:.2}:{x:0,w:2,y0:1,y1:c.h-.9,k:'grid',arch:1,n:4,r:5,t:.18}],add:g=>{g.m('trim');g.b(-c.cw/2-.22,-.05,0,-c.cw/2+.22,c.h-.15,.2,.03);}})});const f=s.f,y=Math.min(3.6,h*.62);g.M=shift(f,f.L/2,0);g.m('flat');const w=f.L/2-.3,n=Math.max(2,Math.round(f.L/4.2));if(RM>3.2)g.b(-w,y,0,w,y+.16,2.9,.05);g.m('metal');if(RM>3.2)for(let k=0;k<=n;k++){const x=-w+.25+(2*w-.5)*k/n;disc(g,x,-.05,2.55,.09,y+.05,10);K.beam(g,[x,y-.8,2.55],[x,y,1.7],.05,WH);K.beam(g,[x,y,.1],[x,y-.01,2.8],.06,WH);}
   const H=h+3.1;g.M=shift(f,s.dx,0);g.m('wall');g.b(-2.3,h-.3,-1,2.3,H,.35,.05);g.m('trim');g.b(-2.55,H-.05,-1.2,2.55,H+.25,.55,.06);g.M=shift(f,s.dx,h+2.05,.35);clock(g,.8);sign(g,f,s.dx,h+.42,.36,'STATION',4,.55,0);},
 kindergarten(g,p,h,F){const s=std(g,p,h,F,{y0:.3,fh:3.2,bay:3.6,bands:h>5?1:0,par:.45,cell:c=>c.d&&c.f===0?{ops:[door('gdoor',1.7,2.35)],add:g=>{g.m('trim');if(RM>2){g.b(-1.75,-.35,0,-1.4,3,1.5,.06);g.b(1.4,-.35,0,1.75,3,1.5,.06);}g.b(-1.75,2.7,0,1.75,3.05,1.6,.08);steps(g,-1.35,1.35,1.2,1,.3);}}:{ops:[(c.m+c.f+c.i)%3===1?{x:0,w:1.7,y0:.5,y1:2.35,k:'grid',n:2,r:3,t:.18}:(c.m+c.f+c.i)%3===2?{x:0,w:1.9,y0:.45,y1:2.35,k:'grid',n:2,r:2,t:.18}:{x:0,w:1.7,y0:.5,y1:2.4,k:'grid',arch:1,n:2,r:3,t:.18}]}});const w=Math.min(s.f.L*.7,8);sign(g,s.f,s.dx,h+.75,-.05,'KINDERGARTEN',w,.6);
   g.m('acc');[[-1,.7],[-.35,1],[.3,.7],[.95,1]].forEach(([q,z],i)=>{const x=s.dx+w/2+1+i*.75;if(x>s.f.L-1)return;g.M=shift(s.f,x,h+.55,-.1);g.b(-.3,0,-.3,.3,.6,.3,.06);if(i%2)for(let k=0;k<4;k++){const P=[[-.34,.34],[.34,.34],[.34,-.34],[-.34,-.34]],a=P[k],b=P[(k+1)%4];g.tri([a[0],.6,a[1]],[b[0],.6,b[1]],[0,1.15,0]);}else disc(g,0,.6,0,.24,.3,10,.1);});g.M=null;onRoof(g,p,F,h+.05,[['vent',3,-1]]);},
 university(g,p,h,F){const s=std(g,p,h,F,{y0:.9,fh:3.7,bay:3.4,pl:.2,bo:.14,cell:c=>c.d&&c.f===0?{ops:[door('gdoor',2,2.9,{tr:.8,t:.2})]}:{ops:[c.top&&c.f?{x:0,w:1.5,y0:.7,y1:c.h-.7,k:'grid',arch:1,n:2,r:4,t:.18}:win(0,1.5,.8,2.9,{tr:.72,t:.15})],add:g=>{g.m('trim');g.b(-c.cw/2-.15,0,0,-c.cw/2+.15,c.h,.13,.03);}}});const w=Math.min(s.f.L*.42,13),H=Math.max(3.6,h-1.3);portico(g,s.f,s.dx,w,H,2.4,w>9?6:4,{base:.9,ped:1,r:.36});text(g,'UNIVERSITY',shift(s.f,s.dx,H+.1,PD(2.4)+.1),Math.min(.5,w/8.5),.1);g.M=null;onRoof(g,p,F,h+.05,[['hut',0,-3]]);},
 hospital(g,p,h,F){const s=std(g,p,h,F,{y0:.3,fh:3.4,bay:3.6,bo:.2,cell:c=>c.d?(c.f===0?{ops:[door('gdoor',2.4,2.7,{n:4})]}:{ops:[fixw(c.cw-.3,.05,c.h-.3,{n:3,tr:.5,t:0,sill:0})]}):{ops:[fixw(c.cw-.12,.95,2.55,{n:3,t:.07})],add:g=>{g.m('trim');g.b(-c.cw/2-.05,.8,0,-c.cw/2+.05,2.7,.1,.0);}}});const f=s.f,x=s.dx;g.M=shift(f,x,0);canopy(g,-3.4,3.4,3.1,3.2);g.m('trim');if(RM>3.4)for(const q of [-3,3])g.b(q-.16,-.05,2.6,q+.16,3.1,2.92,.03);sign(g,f,x,3.38,3.1,'HOSPITAL',5,.62,0);g.M=shift(f,x,0);g.m('trim');g.b(-1.7,h-.4,-.5,1.7,h+3,.45,.06);g.m('acc');g.b(-.32,h+.35,.44,.32,h+2.55,.68,.03);g.b(-1.1,h+1.13,.44,1.1,h+1.77,.68,.03);g.M=null;
   const c=mid(p),r=Math.min(4.5,Math.sqrt(area(p))*.22),v=c;if(r>2.6&&poly(v[0],v[1],r+.6,10).every(q=>inP(p,...q))){const y=h+.75,q=poly(v[0],v[1],r,20);g.m('trim');band(g,q,-.4,.05,h,y+.1);g.m('flat');cap(g,off(q,-.3),y);g.M={o:[v[0],y,v[1]],d:f.d,n:f.n,s:1};g.m('acc');for(const q of [-1,1])g.b(q*.8-.18,0,-1.2,q*.8+.18,.05,1.2,0);g.b(-.8,0,-.18,.8,.05,.18,0);g.M=null;}onRoof(g,p,F,h+.05,[]);},
 emergency(g,p,h,F){const f=frame(p,F),G_=Math.min(4,h-.7),s=std(g,p,h,F,{y0:.15,gh:Math.min(4.7,h-.2),bay:(i,L)=>i===F?4.6:3.4,bo:.16,cell:c=>c.f===0&&c.mn?(c.m===c.last&&c.n>1?{ops:[door('gdoor',1.7,2.5)],add:g=>canopy(g,-1.3,1.3,2.8,1.2)}:{ops:[{x:0,w:3.5,y0:0,y1:G_,k:'sect',t:.2}],add:g=>{g.m('trim');g.b(-c.cw/2-.2,-.05,0,-c.cw/2+.2,c.h-.1,.3,.04);}}):{ops:[c.f?win(0,1.7,.9,2.4,{n:3}):win(0,1.2,1.1,2.5)]}});sign(g,f,f.L/2,Math.min(4.42,h-.1),.32,'EMERGENCY',f.L*.6,.46);const S=2.8;g.M=shift(f,f.L-S/2-.3,0,-S/2-.3);if(inP(p,g.M.o[0]-f.n[0]*S/2,g.M.o[2]-f.n[1]*S/2)){const H=h+4.6;g.m('wall');g.b(-S/2,h-.2,-S/2,S/2,H,S/2,.05);g.m('trim');g.b(-S/2-.2,H,-S/2-.2,S/2+.2,H+.3,S/2+.2,.06);g.m('metal');for(const z of [-1,1])for(let k=0;k<6;k++){g.b(-S*.3,H-1.6+k*.2,z>0?S/2:-S/2-.05,S*.3,H-1.48+k*.2,z>0?S/2+.05:-S/2,0);}disc(g,0,H+.3,0,.05,2.2,6);}g.M=f;g.m('acc');for(const x of [.8,f.L*.33])if(x<f.L-4){disc(g,x,h+.52,-.08,.22,.12,10);disc(g,x,h+.64,-.08,.18,.3,10,.12);}g.M=null;onRoof(g,p,F,h+.05,[]);},
 military(g,p,h,F){const s=std(g,p,h,F,{y0:.5,fh:3.2,bay:3.2,pl:.22,par:.9,cell:c=>c.d&&c.f===0?{ops:[{x:0,w:2.4,y0:0,y1:2.7,k:'door',n:2,t:.28}]}:{ops:[win(0,.95,1.3,2.2,{n:1,t:.14})],add:g=>{g.m('metal');for(let k=0;k<5;k++)g.b(-.4+k*.2-.018,1.28,.02,-.4+k*.2+.018,2.22,.06,0);g.m('trim');g.b(-c.cw/2-.22,-.05,0,-c.cw/2+.22,c.h-.1,.3,.05);}}});g.m('metal');const O=off(p,-.05);O.forEach((a,i)=>{const b=O[(i+1)%O.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/2.2)),P=(t,y)=>[a[0]+(b[0]-a[0])*t,y,a[1]+(b[1]-a[1])*t];g.M=null;for(let k=0;k<n;k++){const q=P(k/n,0);disc(g,q[0],h+.85,q[2],.035,.9,5);}for(const y of [1.15,1.4,1.65])K.beam(g,P(0,h+y),P(1,h+y),.014,WH);});
   const f=s.f,S=2.6;g.M=shift(f,1.9,0,-1.9);const H=h+1.2;g.m('wall');g.b(-S/2,h,-S/2,S/2,H+1,S/2,.05);g.m('trim');for(const x of [-1,1])for(const z of [-1,1])g.b(x*(S/2-.1)-.1,H+1,z*(S/2-.1)-.1,x*(S/2-.1)+.1,H+2.3,z*(S/2-.1)+.1,.02);g.b(-S/2-.4,H+2.3,-S/2-.4,S/2+.4,H+2.55,S/2+.4,.07);g.m('metal');disc(g,.7,H+1,1.2,.22,.3,10,.28);g.M=null;onRoof(g,p,F,h+.05,[['hut',2,-1],['vent',4.5,0]]);},
 culture(g,p,h,F){const s=std(g,p,h,F,{y0:.9,fh:99,bay:4,bands:0,par:.9,pl:.25,cell:c=>c.mn?{ops:[c.d?door('gdoor',c.cw-1,Math.min(3,c.h-.6),{n:4,tr:.8,t:.12}):fixw(c.cw-1,.2,c.h-1.3,{n:3,tr:.6,t:.12,sill:0})]}:{ops:c.m%2?[{x:0,w:1,y0:.8,y1:c.h-1.2,k:'grid',n:2,r:6,t:.14}]:[],add:g=>{if(c.m%2)return;g.m('trim');closed(g,R(0,c.cw-1.3,.75,c.h-1.35),R(0,c.cw-1,.6,c.h-1.2),0,.08,.02);}}});const f=s.f,w=f.L*.94,n=Math.max(4,Math.round(w/4)*1+1),H=h-.95;portico(g,f,f.L/2,w,H,2.6,n,{base:.9,r:.34});g.m('acc');for(let k=0;k<n-1;k+=2){const x=f.L/2-w/2+.35+(w-.7)*(k+.5)/(n-1);if(Math.abs(x-s.dx)<2)continue;g.M=shift(f,x,0,PD(2.6)-.3);g.b(-.7,H-3.4,0,.7,H-.15,.06,.01);g.b(-.8,H-.18,-.03,.8,H-.1,.1,0);}sign(g,f,f.L/2,h+.95,1.2,'CULTURE',f.L*.5,1.2,0);g.M=shift(f,f.L/2,0,1.2);g.m('trim');g.b(-3.6,h-.2,-.5,3.6,h+.95,.3,.05);g.M=null;const c=mid(p);if(area(p)>250){const L=f.L*.25;g.M={o:[c[0]-f.n[0]*2,0,c[1]-f.n[1]*2],d:f.d,n:f.n,s:1};if(inP(p,g.M.o[0]+f.d[0]*L,g.M.o[2]+f.d[1]*L)&&inP(p,g.M.o[0]-f.d[0]*L,g.M.o[2]-f.d[1]*L)){g.m('wall');g.b(-L,h,-2.6,L,h+3,2.6,.05);g.m('trim');g.b(-L-.25,h+3,-2.85,L+.25,h+3.35,2.85,.07);}g.M=null;}},
 sport(g,p,h,F){const f=frame(p,F),r=Math.min(3.6,f.L*.12),hb=h-r*.55,y0=.35;const cut=walls(g,p,y0,[hb-y0],4.4,c=>{const mn=c.i===F,d=mn&&c.m===c.n>>1,pil=g=>{g.m('trim');g.b(-c.cw/2-.18,-.05,0,-c.cw/2+.18,c.h,.5,.05);};return d?{ops:[door('gdoor',3.2,2.8,{n:4,t:.14})],add:g=>{pil(g);canopy(g,-2.1,2.1,3.05,1.8,1);}}:{ops:[fixw(c.cw-.7,c.h-2.1,c.h-.5,{n:4,t:.1,sill:0})],add:g=>{pil(g);g.m('trim');K.beam(g,[-c.cw/2+.3,.1,.05],[c.cw/2-.3,c.h-2.5,.05],.09,WH,.05);K.beam(g,[c.cw/2-.3,.1,.05],[-c.cw/2+.3,c.h-2.5,.05],.09,WH,.05);}};});plinth(g,p,y0,cut,.15);g.m('trim');band(g,p,-.1,.3,hb-.2,hb+.12);strips(g,off(p,.15),F,hb+.1,16,t=>.15+r*4*t*(1-t));const n=Math.max(1,Math.round(f.L/4.4));sign(g,f,f.L/2,hb+.35,.16,'SPORT',f.L*.3,Math.min(1.5,r*.45));},
 government(g,p,h,F){const s=std(g,p,h,F,{y0:1,fh:3.8,bay:3.3,pl:.25,bo:.16,pitch:.42,ro:{hip:1,max:3.6,ov:.45},cell:c=>c.d&&c.f===0?{ops:[door('gdoor',1.9,2.9,{t:.2,tr:.8})]}:{ops:[win(0,1.35,.75,2.75,{tr:.72,t:.15})],add:g=>{g.m('trim');if(c.f<2){const y=2.98;g.b(-1,y,0,1,y+.12,.28,.03);if(c.f===1){g.tri([-1,y+.12,.2],[1,y+.12,.2],[0,y+.55,.2]);K.beam(g,[-1,y+.14,.12],[0,y+.58,.12],.06,WH,.14);K.beam(g,[0,y+.58,.12],[1,y+.14,.12],.06,WH,.14);}}}}});g.m('trim');band(g,p,0,.35,h-.4,h-.05,{c:.06});const f=s.f,w=Math.min(f.L*.4,11),H=Math.max(3.6,h-1.2);portico(g,f,s.dx,w,H,2.3,4,{base:1,ped:1,r:.34});text(g,'GOVERNMENT',shift(f,s.dx,H+.12,PD(2.3)+.1),Math.min(.46,w/9),.1);const c=mid(p),y=s.r&&s.r.at&&s.r.at(c[0],c[1]);if(y){const r=Math.min(2.4,Math.sqrt(area(p))*.1),t=s.r.top;g.m('wall');g.M=null;disc(g,c[0],y-1.2,c[1],r,t-y+2.2,16);g.m('trim');disc(g,c[0],t+1,c[1],r+.25,.2,16);for(let k=0;k<8;k++){const a=k*Math.PI/4;disc(g,c[0]+Math.cos(a)*r*.85,t+1.2,c[1]+Math.sin(a)*r*.85,.14,1.7,8);}g.m('glass');disc(g,c[0],t+1.2,c[1],r*.65,1.7,12);g.m('trim');disc(g,c[0],t+2.9,c[1],r+.15,.25,16);g.m('roof');for(let k=0;k<5;k++){const a=k/5*Math.PI/2,b=(k+1)/5*Math.PI/2;disc(g,c[0],t+3.15+Math.sin(a)*r,c[1],r*Math.cos(a),r*(Math.sin(b)-Math.sin(a)),16,Math.max(.03,r*Math.cos(b)));}flag(g,c[0],t+3.1+r,c[1],3);}},
 public(g,p,h,F){const s=std(g,p,h,F,{y0:.5,fh:3.4,bay:3.4,cell:c=>c.d?(c.f===0?{ops:[door('gdoor',2,2.6,{n:2,t:.16})],add:g=>{canopy(g,-1.7,1.7,2.9,1.9,1);steps(g,-1.6,1.6,1.7,3,.55);}}:{ops:[fixw(2.2,.3,c.h-.5,{n:3,tr:.6})]}):{ops:[win(0,1.8,.85,2.55,{n:3,t:.12})]}});g.M=shift(s.f,Math.min(s.f.L-1.2,s.dx+4),0,.12);g.M=null;g.M=s.f;for(const q of [-2,0,2])flag(g,s.dx+q,h+.5,-.1,3.4);g.M=null;onRoof(g,p,F,h+.05,[['hut',-3,-1]]);},
 castle(g,p,h,F){ // sima falú, mai vár: karcsú sötét ablakok, tiszta pártázat, nyolcszögű tornyok üveg kilátószinttel
  const s=std(g,p,h,F,{y0:.5,fh:4,bay:4.4,pl:.16,bands:0,par:.2,cell:c=>c.d&&c.f===0?{ops:[{x:0,w:Math.min(3,c.cw-1),y0:0,y1:Math.min(3.3,c.h-.4),k:'gdoor',n:2,t:0,d:.35}],add:g=>{const w=Math.min(3,c.cw-1)/2,H=Math.min(3.3,c.h-.4);g.m('acc');for(const q of [-1,1])g.b(q*(w+.2)-.2,-.5,0,q*(w+.2)+.2,H,.5,.04);g.b(-w-.4,H,0,w+.4,H+.45,.5,.04);}}:{ops:c.f===0?c.m%2?[{x:0,w:.6,y0:1,y1:Math.min(3.1,c.h-.6),k:'fix',n:1,t:0,d:.3,sill:0}]:[]:[-.75,.75].slice(0,c.cw>3?2:1).map(x=>({x:c.cw>3?x:0,w:.7,y0:.5,y1:Math.max(1.6,c.h-1),k:'fix',n:1,t:0,d:.3,sill:0}))}});
  const merlons=(q,y,w,gap)=>{g.m('lit');band(g,q,-.35,.16,y-.25,y+.1);g.m('wall');band(g,q,-.35,0,y+.1,y+.45);q.forEach((_,i)=>{const f=frame(q,i),n=Math.max(1,Math.round(f.L/(w+gap)));g.M=f;for(let k=0;k<n;k++){const x=f.L*(k+.5)/n;g.b(x-w/2,y+.45,-.35,x+w/2,y+1.25,0,.03);}});g.M=null;};merlons(p,h+.2,1.5,.9);
  const cr=p.map((q,i)=>{const a=p[(i+p.length-1)%p.length],b=p[(i+1)%p.length];return {q,c:(q[0]-a[0])*(b[1]-q[1])-(q[1]-a[1])*(b[0]-q[0]),l:Math.min(Math.hypot(q[0]-a[0],q[1]-a[1]),Math.hypot(b[0]-q[0],b[1]-q[1]))};}).filter(c=>c.c>0&&c.l>4).sort((a,b)=>b.l-a.l).slice(0,6),r=Math.min(2.7,Math.sqrt(area(p))*.13,Math.max(1,RM*.75));
  cr.forEach(({q},k)=>{const H=h+(k%2?2.2:4.2),t=poly(q[0],q[1],r,8),up=poly(q[0],q[1],r+.3,8);g.M=null;g.m('base');disc(g,q[0],-.05,q[1],r+.16,.6,8);
   t.forEach((_,i)=>{const w=frame(t,i);g.m('wall');cell(g,shift(w,w.L/2,.4),w.L,H-.4,i%2&&w.L>1?[{x:0,w:.42,y0:1.6,y1:H-1.6,k:'fix',n:1,t:0,d:.2}]:[]);});
   if(k%2){merlons(t,H,r*.5,.5);g.m('flat');cap(g,t,H+.1);return;}
   g.M=null;g.m('trim');disc(g,q[0],H-.05,q[1],r+.3,.25,8);up.forEach((_,i)=>{const w=frame(up,i);g.m('wall');cell(g,shift(w,w.L/2,H+.2),w.L,1.7,[{x:0,w:w.L-.24,y0:.35,y1:1.6,k:'fix',n:1,t:0,d:.08}]);});
   g.M=null;g.m('lit');disc(g,q[0],H+1.9,q[1],r+.6,.3,8);g.m('roof');disc(g,q[0],H+2.2,q[1],r+.35,r*.85,8,.05);if(k===0){g.m('metal');flag(g,q[0],H+2.2+r*.85,q[1],2.2);}});},
 shed(g,p,h,F){std(g,p,h,F,{y0:.15,fh:99,bay:2.6,bands:0,pitch:.45,ro:{max:2,ov:.28},cell:c=>c.d?{ops:[door('door',Math.min(1.1,c.cw-.5),Math.min(1.95,c.h-.15),{n:1,t:.09})],add:g=>ribs(g,c.cw,0,c.h,.24,x=>Math.abs(x)<.75,.04)}:{ops:c.m%2===0&&c.cw>1.6?[win(0,.75,1,1.6,{t:.08})]:[],add:g=>ribs(g,c.cw,0,c.h,.24,x=>c.m%2===0&&c.cw>1.6&&Math.abs(x)<.62,.04)}});},
 toilets(g,p,h,F){const s=std(g,p,h,F,{y0:.15,fh:99,bay:(i,L)=>i===F?L/Math.max(2,Math.round(L/2.4)):2.4,bands:0,par:.3,cell:c=>c.mn&&c.m<2?{ops:[door('door',.95,2.05,{t:.1})],add:g=>{const x=.82;g.m('acc');g.b(x-.17,1.3,0,x+.17,1.85,.03,0);disc(g,x,1.68,.05,.05,.1,8);if(c.m)g.b(x-.07,1.38,.03,x+.07,1.66,.07,0);else{g.tri([x-.13,1.38,.05],[x+.13,1.38,.05],[x,1.68,.05]);}canopy(g,-.75,.75,2.3,.7);}}:{ops:[fixw(Math.min(1.5,c.cw-.6),c.h-.95,c.h-.45,{n:2,t:.08})]}});sign(g,s.f,s.f.L/2,h+.05,.15,'WC',s.f.L*.4,.5);onRoof(g,p,F,h+.05,[['vent',-.8,0],['vent',.8,0]]);},
 roof(g,p,h,F){const I=off(p,-.35),q=area(I)>.3?I:p;q.forEach((a,i)=>{const b=q[(i+1)%q.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/4.5));for(let k=0;k<n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;g.M=null;g.m('base');disc(g,x,-.02,z,.2,.16,10);g.m('metal');disc(g,x,.1,z,.085,h-.4,10);disc(g,x,h-.65,z,.09,.3,10,.22);}});g.m('trim');band(g,p,-.3,.15,h-.35,h+.02,{c:.04});g.m('flat');cap(g,p,h);g.M=null;g.m('trim');for(const t of THREE.ShapeUtils.triangulateShape(p.map(q=>new THREE.Vector2(q[0],q[1])),[])){let [a,b,c]=t.map(i=>[p[i][0],h-.28,p[i][1]]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0)[b,c]=[c,b];g.tri(a,b,c);}
   const f=frame(p,F);for(const u of [1.4]){for(let x=1.2;x<f.L-1;x+=2.2){g.m('roof');g.M=shift(f,x,h,0);}}g.M=null;const c=mid(p);if(area(p)>8&&inP(off(p,-1),...c)){g.M={o:[c[0],0,c[1]],d:f.d,n:f.n,s:1};g.m('door');for(const z of [-.18,0,.18])g.b(-.9,.42,z-.07,.9,.48,z+.07,.01);g.m('metal');for(const x of [-.65,.65])g.b(x-.05,0,-.22,x+.05,.42,.22,.01);g.M=null;}},
 container(g,p,h,F){std(g,p,h,F,{y0:.12,fh:2.7,bay:3,bands:1,bo:.05,par:.06,cell:c=>c.d&&c.f===0?{ops:[door('door',.9,2.05,{t:.07})],add:g=>{ribs(g,c.cw,.1,c.h-.15,.26,x=>Math.abs(x)<.62);steps(g,-.5,.5,.5,1,.12);}}:c.mn||c.m%3===1?{ops:[win(0,1.1,.95,1.95,{t:.07})],add:g=>ribs(g,c.cw,.1,c.h-.15,.26,x=>Math.abs(x)<.72)}:{add:g=>ribs(g,c.cw,.1,c.h-.15,.26)}});g.m('metal');p.forEach(q=>{g.M=null;for(const y of [0,h-.25])g.b(q[0]-.13,y,q[1]-.13,q[0]+.13,y+.25,q[1]+.13,.03);g.b(q[0]-.09,0,q[1]-.09,q[0]+.09,h,q[1]+.09,.02);});onRoof(g,p,F,h+.05,[]);},
 construction(g,p,h,F){const f=frame(p,F),n=Math.max(2,Math.round(h/3)),fh=h/n;for(let l=0;l<n;l++){const y=l*fh;g.m('base');band(g,p,-.3,.0,y-.25,y+.02);cap(g,off(p,-.2),y+.01);g.M=null;for(const t of THREE.ShapeUtils.triangulateShape(p.map(q=>new THREE.Vector2(q[0],q[1])),[])){let [a,b,c]=t.map(i=>[p[i][0],y-.2,p[i][1]]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0)[b,c]=[c,b];g.tri(a,b,c);}
    const col=(x,z,H)=>{g.m('wall');g.M={o:[x,0,z],d:f.d,n:f.n,s:1};g.b(-.2,y,-.2,.2,y+H,.2,.02);if(l===n-1){g.m('metal');for(const a of [-.12,.12])for(const b of [-.12,.12])g.b(a-.015,y+H,b-.015,a+.015,y+H+.7,b+.015,0);}g.M=null;};off(p,-.4).forEach((a,i,Q)=>{const b=Q[(i+1)%Q.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.round(L/4.5));for(let k=0;k<m;k++)col(a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m,l===n-1?fh*.6:fh-.25);});for(const q of spots(p,F,4.5,3))col(q[2],q[3],l===n-1?fh*.6:fh-.25);
    if(l<n-1)p.forEach((_,i)=>{const w=frame(p,i),m=Math.max(1,Math.round(w.L/4.5));for(let k=0;k<m;k++)if(l<1||hsh(i*5+k+l*11)<.45){const cw=w.L/m;cell(g,shift(w,cw*(k+.5),y),cw,fh-.25,[{x:0,w:1.5,y0:l||i!==F?.9:.02,y1:2.2,k:'hole',t:0,d:.3}]);}else{g.m('metal');g.M=w;for(const q of [.55,1.05])g.b(w.L*k/m,y+q,-.12,w.L*(k+1)/m,y+q+.05,-.07,0);g.M=null;}});}
   // állvány a főhomlokzaton
   g.M=f;const m=RM>1.5?Math.max(1,Math.round(f.L/2.4)):0;g.m('metal');if(m)for(let k=0;k<=m;k++)for(const z of [.35,1.25])g.b(f.L*k/m-.035,0,z-.035,f.L*k/m+.035,h+.6,z+.035,0);if(m)for(let y=2;y<h+.3;y+=2){g.m('door');g.b(0,y,.35,f.L,y+.07,1.25,.01);g.m('metal');for(const q of [.5,1])g.b(0,y+q,1.22,f.L,y+q+.045,1.27,0);for(let k=0;k<m;k+=2)K.beam(g,[f.L*k/m,y-2,1.28],[f.L*(k+1)/m,y,1.28],.025,WH);}g.M=null;
   const c=mid(p);if(area(p)>60){const H=h+11,A=Math.min(16,Math.sqrt(area(p))),tr=(a,b,w,k)=>{const D=b.map((v,i)=>v-a[i]),up=Math.abs(D[1])>1,o4=up?[[-w,0,-w],[w,0,-w],[w,0,w],[-w,0,w]]:[[0,-w,-w],[0,-w,w],[0,w,0]];o4.forEach((q,i)=>{const e=o4[(i+1)%o4.length],P=(q,t)=>a.map((v,j)=>v+D[j]*t+q[j]);K.beam(g,P(q,0),P(q,1).map((v,j)=>v+(up&&j===0?.001:0)),.06,WH);for(let s=0;s<k;s++)K.beam(g,P(q,s/k),P(e,(s+1)/k),.03,WH);});};g.M={o:[c[0],0,c[1]],d:f.d,n:f.n,s:1};g.m('acc');tr([0,0,0],[0,H,0],.55,Math.round(H/1.2));tr([-A*.35,H,0],[A,H,0],.45,Math.round(A*1.1));g.b(-A*.35,H-1.2,-.7,-A*.35+1.6,H+.2,.7,.05);g.b(.6,H-1.5,-.6,1.8,H-.3,.6,.06);g.b(-.3,H,-.3,.3,H+2.4,.3,.03);K.beam(g,[0,H+2.4,0],[A*.75,H+.45,0],.03,WH);K.beam(g,[0,H+2.4,0],[-A*.3,H+.45,0],.03,WH);g.m('metal');K.beam(g,[A*.7,H-.4,0],[A*.7+.01,h+3.4,0],.02,WH);g.b(A*.7-.7,h+2.6,-.5,A*.7+.7,h+3.2,.5,.03);g.M=null;}},
 ruin(g,p,h,F){p.forEach((_,i)=>{const w=frame(p,i),n=Math.max(1,Math.round(w.L/1.1)),cw=w.L/n;g.M=w;let q=.7;for(let k=0;k<n;k++){q=Math.max(.18,Math.min(1,q+(hsh(i*13+k*3.1)-.5)*.55));const x0=k*cw,x1=x0+cw,H=h*q,wn=k%3===1&&cw>.7;g.m('wall');for(let y=0,f=0;y<H;y+=3,f++){const T=Math.min(H,y+3);if(!wn){g.b(x0,y,-.4,x1,T,0,0);continue;}if(f===0&&i===F&&k===(n>>1)-(n>>1)%3+1){if(T-y>2.2)g.b(x0,y+2.2,-.4,x1,T,0,0);continue;}g.b(x0,y,-.4,x1,Math.min(T,y+.9),0,0);if(T>y+2.3){g.b(x0,y+2.2,-.4,x1,T,0,0);g.m('trim');g.b(x0-.08,y+2.1,-.1,x1+.08,y+2.25,.07,.02);g.m('wall');}if(T>y+.9){g.m('trim');g.b(x0-.05,y+.84,-.42,x1+.05,y+.94,.1,.02);g.m('wall');}}for(let b=0;b<3;b++){const a=x0+cw*(b+.1)/3;if(hsh(k*9+b+i*5)>.35&&!wn)g.b(a,H-.02,-.38,a+cw*.26,H+.12+hsh(k+b*3)*.35,-.03,.03);}}});g.M=null;const f=frame(p,F);g.m('base');cap(g,off(p,-.2),.06);spots(p,F,1.3,.9).forEach((q,k)=>{if(hsh(k*2.3)<.45)return;on(g,p,F,.05,q,g=>{const a=hsh(k)*2,s=.18+hsh(k+7)*.35;g.M.d=[Math.cos(a),Math.sin(a)];g.M.n=[-Math.sin(a),Math.cos(a)];g.m('wall');g.b(-s,0,-s*.7,s,s*.9,s*.7,.05);if(k%5===0){g.m('door');K.beam(g,[-1.2,.1,0],[1.1,1.1,.3],.09,WH);}});});},
 plain(g,p,h,F){std(g,p,h,F,{y0:.35,fh:3,bay:3.4,bands:0,par:.4,cell:c=>c.d&&c.f===0?{ops:[door('door',1.1,2.2)],add:g=>canopy(g,-.9,.9,2.45,.8)}:{ops:[win(0,1.2,.9,2.2,{n:1})]}});onRoof(g,p,F,h+.05,[['vent',0,0]]);}
});
KIND.hole=()=>{};KIND.cir=(g,o,d)=>{g.m('frame');const r=o.w/2,y=(o.y0+o.y1)/2;closed(g,shape({...o,w:o.w-.14,y0:o.y0+.07,y1:o.y1-.07}),shape(o),d+.02,d+.1,.015);g.b(-.03+o.x,y-r,d+.02,.03+o.x,y+r,d+.09,0);g.b(o.x-r,y-.03,d+.02,o.x+r,y+.03,d+.09,0);};
function clock(g,r){const c=[],q=[];for(let k=0;k<=24;k++){const t=-k/24*6.2832;c.push([Math.cos(t)*r*.86,Math.sin(t)*r*.86]);q.push([Math.cos(t)*r,Math.sin(t)*r]);}g.m('metal');g.ring(c,q,-.02,.12,WH,.02);for(let k=0;k<12;k++){const t=k*Math.PI/6,a=[Math.cos(t)*r*.68,Math.sin(t)*r*.68];g.b(a[0]-.03,a[1]-.03,0,a[0]+.03,a[1]+.03,.05,0);}g.b(-.03,-.04,0,.03,r*.6,.08,0);g.b(-.04,-.03,0,r*.42,.03,.08,0);}
/* a játék típuskulcsa -> modell; minden kulcsnak van párja */
const KEY={house:'house',industrial:'factory',religious:'church',unknown:'plain',other:'plain'};
const typeFor=b=>b.ty==='apartments'?(b.h>24?'panel':hsh(+String(b.id).replace(/\D/g,'')%9973)<.5?'apartments':'modern'):b.ty==='farm'&&/greenhouse|conservatory/.test(b.tg||'')?'greenhouse':KEY[b.ty]||b.ty;
// alaprajz tisztítása: ismétlődő és egy egyenesbe eső pontok ki, egységes körüljárás
const clean=P=>{const p=P.map(q=>[q[0],q[1]]);if(area(p)<0)p.reverse();for(let ch=1;ch&&p.length>3;){ch=0;for(let i=0;i<p.length;i++){const N=p.length,a=p[(i+N-1)%N],q=p[i],e=p[(i+1)%N],ux=q[0]-a[0],uz=q[1]-a[1],vx=e[0]-q[0],vz=e[1]-q[1];if(Math.hypot(ux,uz)<.45||Math.abs(Math.atan2(ux*vz-uz*vx,ux*vx+uz*vz))<.09){p.splice(i,1);ch=1;break;}}}return p;};

/* önálló féltető: vékony lemez szegélysávval, az alja és az oszlopok a build-ben */
T.awn=(g,p,h,F,b)=>{for(const q of b.pumps||[])island(g,{o:[q[0],q[2],q[1]],d:q[3],n:q[4],s:1},0);g.m('trim');band(g,p,-.25,.06,0,h,{c:.03});if(h>.4){g.m('metal');band(g,p,-.05,.1,h*.3,h*.55,{c:.01});}g.m('flat');cap(g,off(p,-.2),h-.04);};
/* épületrész és egyéb tömb: szintek ablakkal, ajtó és felirat nélkül, a térkép tetőformájával */
Object.assign(T,{part(g,p,h,F,b){const rh=b.rh||0,ch=/church|religious/.test(b.ty||'');walls(g,p,0,lv(h,0,ch?6:3.2),ch?4:3.2,c=>c.cw<1.7?{}:{ops:[ch?{x:0,w:1,y0:1.4,y1:c.h-1,k:'lancet',arch:1,t:.14}:win(0,1.3,.9,2.3)]});top(g,p,h,b,rh);},
 /* földszint az út fölé nyúló ház alatt: az átjáró felé sima fal, máshol kirakat vagy ablak és bejárat */
 base(g,p,h,F,b){const shop=/shop|retail|commercial|office|bank|restaurant|supermarket|mall/.test(b.ty||'')||b.sg&&b.sg.length,wn={},free=i=>!(b.open&&b.open[i]);walls(g,p,0,[h],shop?4:3.2,c=>{if(!free(c.i)||c.cw<1.7)return {};const dr=c.i===F&&c.m===Math.floor(c.n/2);if(dr)return {ops:[{x:0,w:1.2,y0:0,y1:2.5,k:'door'}]};return {ops:[shop?{x:0,w:c.cw-.8,y0:.45,y1:3,k:'win'}:win(0,1.1,1,2.5)]};});},
 solid(g,p,h,F,b){g.m('wall');p.forEach((_,i)=>{const f=frame(p,i);g.M=f;g.quad([0,0,0],[f.L,0,0],[f.L,h,0],[0,h,0]);});g.M=null;top(g,p,h,b,b.rh||0,1);}});
function top(g,p,h,b,rh,bare){if(rh>.3&&/pyramid|dome|onion|cone|spire/.test(b.rs||'')){const c=mid(p),rd=/dome|onion/.test(b.rs),n=rd?5:1;g.M=null;g.m('roof');for(let k=0;k<n;k++){const s=t=>rd?Math.cos(t*Math.PI/2):1-t,y=t=>h+rh*(rd?Math.sin(t*Math.PI/2):t),a=k/n,e=(k+1)/n;p.forEach((q,i)=>{const r=p[(i+1)%p.length],V=(q,t)=>[c[0]+(q[0]-c[0])*s(t),y(t),c[1]+(q[1]-c[1])*s(t)];g.quad(V(r,a),V(q,a),V(q,e),V(r,e));});}}
 else if(rh>.3&&p.length>2)roof(g,p,h,9,{max:rh,ov:bare?.05:.3});else if(bare){g.m('flat');cap(g,p,h);}else flatRoof(g,p,h,.5);}
/* egy csempe összes háza. L: 0 közeli, 1 középső, 2 távoli. A házak a csempe közepéhez képest vannak megadva. */
function build(list,L){const g=new B(L);let err=0;for(const b of list){const nv=g.nv,ni=g.ni;g.hh=Math.max(3,Math.min(14,b.h));const go=k=>{RM=b.room;SG=b.sg||[];FUEL=!!b.fuel;DET=!!b.det;SEED=b.cj*31+b.cr*7+Math.round(b.h*10);KT=b.ty||'';FR=b.F;ROOM=b.room;NB=b.nb;P0=b.p;g.M=null;g.st=0;g.ox=b.x;g.oy=b.y;g.oz=b.z;T[k](g,b.p,b.h,b.F,b);};
   try{go(b.k);if(b.det&&!/^(solid|awn|part|base|ruin|construction|greenhouse)$/.test(b.k))pipes(g,b);}catch(e){err++;g.nv=nv;g.ni=ni;try{go('solid');}catch(q){g.nv=nv;g.ni=ni;}}
   g.M=null;if(b.skirt>.05){g.m('base');b.p.forEach((_,i)=>{const f=frame(b.p,i);g.M=f;g.quad([0,-b.skirt,0],[f.L,-b.skirt,0],[f.L,.02,0],[0,.02,0]);});}
   for(const c of b.cols||[]){g.M=null;g.m('trim');if(L<2)disc(g,c[0],c[2],c[1],c[3]||.28,-c[2],L?8:12);else{const w=(c[3]||.28)*.9;g.b(c[0]-w,c[2],c[1]-w,c[0]+w,0,c[1]+w,0);}}
   if(b.under){g.M=null;g.m('trim');for(const t of THREE.ShapeUtils.triangulateShape(b.p.map(q=>new THREE.Vector2(q[0],q[1])),[])){let [a,c,d]=t.map(i=>[b.p[i][0],0,b.p[i][1]]);if((c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2])>0)[c,d]=[d,c];g.tri(a,c,d);}}for(let i=nv;i<g.nv;i++)if(g.R[i*2]!==56){g.ID[i]=b.cr;g.R[i*2+1]=b.cj;}}
 const n=g.nv,P=g.P,q=new Int16Array(n*4),c=new Uint8Array(n*4);let s=1e-3,rad=0;for(let i=0;i<n*3;i++){const a=Math.abs(P[i]);if(a>s)s=a;}for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];rad=Math.max(rad,x*x+y*y+z*z);q[i*4]=Math.round(x/s*32767);q[i*4+1]=Math.round(y/s*32767);q[i*4+2]=Math.round(z/s*32767);c[i*4]=g.S[i];c[i*4+1]=g.R[i*2];c[i*4+2]=g.ID[i];c[i*4+3]=g.R[i*2+1];}
 return {s,r:Math.sqrt(rad),p:q,n:g.N.slice(0,n*4),c,i:n<65536?new Uint16Array(g.I.subarray(0,g.ni)):g.I.slice(0,g.ni),err};}
return {build,clean,frame,area,mid,inP,typeFor,T,B,beam:K.beam};
};
const K=CORE(),SUB=40,TINT=.80,S={eye:new THREE.Vector3(),blocks:new Map(),cells:[],mode:'white',det:true,on:false,stats:{built:0,ms:0,err:0,tris:[0,0,0]}};
let C=null,mats=null,pool=[],busy=0,seq=0;const wait=new Map();
/* --- előkészítés: házak rácsa, utak, csempék --- */
/* ---------- színek ----------
   Minden csúcs négy bájtot visz: árnyalat, szerep (fal, tető, ajtó…), a ház színsora, egyedi eltérés. A színt az árnyaló a palettaképből veszi, ezért a paletta menet közben cserélhető.
   Csak a paletta alapszínei szerepelnek benne; az árnyékos oldal színét a palette.js fénye adja. */
const GROUPS=['res','panel','house','shop','office','public','industry','stone','shed','wood'],
 GROUP={apartments:'res',residential:'res',dormitory:'res',hotel:'res',terrace:'house',house:'house',semi:'house',cabin:'wood',shop:'shop',food:'shop',kiosk:'shop',market:'shop',commercial:'shop',bank:'office',office:'office',mall:'office',supermarket:'office',
  school:'public',kindergarten:'public',university:'public',hospital:'public',emergency:'public',military:'public',culture:'public',sport:'public',government:'public',public:'public',station:'public',fuel:'office',industrial:'industry',warehouse:'industry',utility:'industry',garage:'shed',parking:'industry',container:'industry',construction:'industry',
  religious:'stone',castle:'stone',ruin:'stone',bridge:'stone',wall:'stone',city_wall:'stone',retaining_wall:'stone',farm:'wood',shed:'wood',toilets:'shed',roof:'office'};
/* Egy betű egy alapszín a palettából. Csoportonként nyolc változat, mindegyik két betű: a fal és a kiemelés (erkély, ponyva, párkány) színe.
   A fehér és pasztell fal van többségben. roofs: ferde tetők, flat: lapos tetők, doors: ajtó és ponyva, ha a kiemelés világos. */
const PALETTES={'Comic':{ink:{w:'#ffffff',v:'#f0ebef',c:'#fee7d5',k:'#fff4a5',p:'#fecba4',g:'#c7c5c7',t:'#d79a6b',r:'#c59a94',b:'#d67958',n:'#b85127',m:'#b59eb6',s:'#6c94c8',a:'#cdfffe',j:'#5bbaa6',l:'#94c473',y:'#e5b350',d:'#848683',o:'#724741',R:'#8c3310',q:'#ad6d63',B:'#495f85',G:'#595958',D:'#2a558b',E:'#288b77',F:'#bd0104',x:'#6aa23c'},
  roofs:'nRobqBnG',flat:'gdg',doors:'EDRyFD',glass:'D',trim:'wvg',frame:'w',base:'dG',metal:'B',unit:'v',leaf:'x',
  res:'wb vs gw kw mw cw ab rv',panel:'ws vj gb aw ks vg wy cb',house:'wb kn yw vw rw lw gb pb',shop:'wy vj as kb gw mw cs lw',office:'gw sw vs ag dw aw mg wj',public:'kw vw gw rw yw aw lw cw',industry:'gd vs dw wg tw sg rw gb',stone:'vg gw kg tg rw vd gd aw',shed:'tw gd ww yc rw kw dg nw',wood:'tn yc bn to nw yo rn tb'}};
const rowOf=(P,g,v)=>P[g].split(' ')[v],pale=q=>'wvcg'.includes(q),SIGN={col:'#7400be'};
/* sorok: 0 = fehér, 1+csoport*8+változat */
const PAL_U={uPal:{value:null},uOn:{value:1},uNight:{value:0},uChance:{value:.4}};let palName='Comic',look='colour';
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
function paletteTexture(){const P=PALETTES[palName],W=16,d=PAL_U.uPal.value?PAL_U.uPal.value.image.data:new Uint8Array(W*256*4),I=k=>hex(P.ink[k]);
 // a lista v-edik betűje, amelyik nem egyezik a fallal
 const at=(l,v,no)=>{for(let i=0;i<l.length;i++){const k=l[(v+i)%l.length];if(k!==no)return I(k);}return I(l[0]);};
 GROUPS.forEach((g,gi)=>{for(let v=0;v<8;v++){const [w,e]=rowOf(P,g,v),soft=pale(e),trim=at(P.trim,0,w),glass=I(P.glass),
  c=[I(w),trim,I(P.frame),glass,at(P.roofs,v+gi,w),I(P.metal),soft?at(P.doors,v+gi,w):I(e),at(P.base,v,w),hex(SIGN.col),I('w'),soft?trim:I(e),at(P.flat,v,w),hex(SIGN.col),I(e),I(P.leaf),I(P.unit)];
  c.forEach((q,j)=>{const i=((1+gi*8+v)*W+j)*4;d[i]=q[0];d[i+1]=q[1];d[i+2]=q[2];d[i+3]=255;});}});
 if(!PAL_U.uPal.value){const t=new THREE.DataTexture(d,W,256,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;PAL_U.uPal.value=t;}PAL_U.uPal.value.needsUpdate=true;}
/* melyik ház melyik sort kapja: a típusa csoportjából, az azonosítója szerint mindig ugyanazt, de a közeli szomszédétól eltérőt */
const num=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,1540483477);return (h^h>>>15)>>>0;};
// mennyire hasonlít két sor falszíne (0–1), a paletták átlagában: a szomszéd más típusú ház se legyen ugyanolyan
const alike=(()=>{const W=Object.values(PALETTES).map(P=>GROUPS.flatMap(g=>[0,1,2,3,4,5,6,7].map(v=>{const q=rowOf(P,g,v);return [...hex(P.ink[q[0]]),pale(q[0])];})));
 return (a,b)=>W.reduce((s,w)=>s+(w[a][3]&&w[b][3]?.1:1)*Math.max(0,1-Math.hypot(w[a][0]-w[b][0],w[a][1]-w[b][1],w[a][2]-w[b][2])/70),0)/W.length;})(),
 ALIKE=new Float32Array(GROUPS.length*8*GROUPS.length*8).map((_,i)=>alike(Math.floor(i/(GROUPS.length*8)),i%(GROUPS.length*8)));
function assign(H){const by=new Map(),inside=o=>{const x=(o.x0+o.x1)/2,z=(o.z0+o.z1)/2;return (C.grid.get(Math.floor(x/20)*100003+Math.floor(z/20))||[]).find(q=>q!==o&&!q.b.part&&!C.type(q.b).solid&&x>q.x0&&x<q.x1&&z>q.z0&&z<q.z1&&K.inP(q.p,x,z));};
 const list=H.slice().sort((a,b)=>(a.b.part?1:0)-(b.b.part?1:0));
 for(const o of list){const b=o.b,id=b.id||o.x0+','+o.z0;o.cj=60+num(id+'j')%136;const same=by.get(id)||b.part&&inside(o);if(same&&same.cr){o.cr=same.cr;o.cj=same.cj;continue;}
  const solid=C.type(b).solid,t=K.typeFor(b);let g=solid?'stone':t==='panel'||t==='modern'?'panel':GROUP[b.ty];if(!g){const s=(o.x1-o.x0)*(o.z1-o.z0);g=b.h<7&&s<60?'shed':b.h<9&&s<320?'house':'res';}
  const use=new Array(8).fill(0),gi=GROUPS.indexOf(g),h=num(id);for(let i=Math.floor((o.x0-12)/20);i<=Math.floor((o.x1+12)/20);i++)for(let k=Math.floor((o.z0-12)/20);k<=Math.floor((o.z1+12)/20);k++)for(const q of C.grid.get(i*100003+k)||[])if(q!==o&&q.cv&&q.x0<o.x1+12&&q.x1>o.x0-12&&q.z0<o.z1+12&&q.z1>o.z0-12)for(let j=0;j<8;j++)use[j]+=ALIKE[(gi*8+j)*GROUPS.length*8+q.cv[0]*8+q.cv[1]];
  let v=0,bs=1e9;for(let j=0;j<8;j++){const s=use[j]*10+(h>>>j*3&7)*.5;if(s<bs){bs=s;v=j;}}
  o.cv=[gi,v];o.cr=1+gi*8+v;
  by.set(id,o);}
 // a messzi tömbök csúcsai ugyanígy
 for(const [key,l] of marks){const m=S.blocks.get(key);if(!m)continue;const n=m.geometry.attributes.normal,c=new Uint8Array(n.count*4);l.forEach(([o,a],i)=>{const e=i+1<l.length?l[i+1][1]:n.count;for(let k=a;k<e;k++){const y=n.getY(k);c[k*4]=y<-.3?230:y>.3?235:244;c[k*4+1]=(y>.9999&&!(o.b.rh>.3)?11:y>.3?4:0)*16+8;c[k*4+2]=o.cr;c[k*4+3]=o.cj;}});m.geometry.setAttribute('house',new THREE.BufferAttribute(c,4,true));}marks.clear();}
const marks=new Map();let markKey=null;
function mark(o,key,at){let l=marks.get(key);if(!l)marks.set(key,l=[]);l.push([o,at]);}
/* az árnyaló: tiszta palettaszín, minta nélkül */
const PAINT_V='#include <common>\nattribute vec4 house;varying vec4 vHo;varying vec3 vHn,vHw;',PAINT_F=`#include <common>
uniform sampler2D uPal;uniform float uOn,uNight,uChance;uniform vec3 uZenith,uHorizon,uSunDir,uSunColor;vec3 hEm=vec3(0.);varying vec4 vHo;varying vec3 vHn,vHw;
${CITYFX.WINDOW_GLSL}
vec3 housePaint(){float role=floor(vHo.y*255./16.),row=floor(vHo.z*255.+.5);
 if(uOn<.5)return vec3(1.);
 if(role==3.)row=1.; // az üveg színe közös
 vec3 col=pow(texture2D(uPal,vec2((role+.5)/16.,(row+.5)/256.)).rgb,vec3(2.2));
 if(role==3.){hEm=fxWindow(col,vHo.xz,floor(vHo.w*255.+.5),normalize(vHn),normalize(cameraPosition-vHw),uNight,uChance,uZenith,uHorizon,uSunDir,uSunColor);return col;} // szoba, függöny, ég tükre, esti lámpa (city-effects.js)
 if((role==9.||role==8.)&&uNight>.3)hEm=col;
 return col;}
`;
function painted(m){m.vertexColors=false;m.customProgramCacheKey=()=>'house';m.onBeforeCompile=s=>{Object.assign(s.uniforms,PAL_U,C.sky());
  s.vertexShader=s.vertexShader.replace('#include <common>',PAINT_V).replace('#include <project_vertex>','#include <project_vertex>\nvHo=house;vHn=normal;vHw=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',PAINT_F).replace('#include <color_fragment>','diffuseColor.rgb*=housePaint();\n#include <color_fragment>').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=hEm;');};return m;}
/* paint({palette,colour,detail,sign}): csere menet közben */
function paint(o){if('detail' in o&&!!o.detail!==S.det){S.det=!!o.detail;for(const j of wait.values())j.old=true;for(const c of S.cells)for(const q of c.kids)for(let L=0;L<3;L++){drop(q,L);q.pend[L]=0;}}
 if(o.palette&&PALETTES[o.palette]){palName=o.palette;paletteTexture();}if(o.sign){SIGN.col=o.sign;paletteTexture();}if('colour' in o)PAL_U.uOn.value=o.colour?1:0;}
function block(mesh,key){S.blocks.set(key,mesh);}
function init(H,cfg){C=cfg;C.grid=new Map();C.road=new Map();const put=(m,k,v)=>{const l=m.get(k);l?l.push(v):m.set(k,[v]);};
 for(const o of H)for(let i=Math.floor(o.x0/20);i<=Math.floor(o.x1/20);i++)for(let k=Math.floor(o.z0/20);k<=Math.floor(o.z1/20);k++)put(C.grid,i*100003+k,o);
 for(const l of C.roads)for(let j=1;j<l.length;j++){const a=l[j-1],b=l[j],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/4));for(let k=0;k<n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;put(C.road,Math.floor(x/30)*100003+Math.floor(z/30),[x,z]);}}
 const by=new Map();for(const o of H){const x=(o.x0+o.x1)/2,z=(o.z0+o.z1)/2,k=Math.floor(x/80)+','+Math.floor(z/80);let c=by.get(k);if(!c){c={key:k,kids:new Map(),x0:1e9,x1:-1e9,z0:1e9,z1:-1e9,y:o.gy};by.set(k,c);}const s=Math.floor(x/SUB)+','+Math.floor(z/SUB);let q=c.kids.get(s);if(!q){q={os:[],m:[null,null,null],pend:[0,0,0],x0:1e9,x1:-1e9,z0:1e9,z1:-1e9,y:o.gy,want:3};c.kids.set(s,q);}q.os.push(o);
  for(const t of [c,q]){t.x0=Math.min(t.x0,o.x0);t.x1=Math.max(t.x1,o.x1);t.z0=Math.min(t.z0,o.z0);t.z1=Math.max(t.z1,o.z1);}}
 S.cells=[...by.values()];for(const c of S.cells)c.kids=[...c.kids.values()];assign(H);paletteTexture();}
/* solid: csak a földtől tömör ház számít (szobor, tető, magasban kezdődő rész nem takar falat) */
const at=(x,z,not,solid)=>{for(const o of C.grid.get(Math.floor(x/20)*100003+Math.floor(z/20))||[])if(o!==not&&x>o.x0&&x<o.x1&&z>o.z0&&z<o.z1&&!(o.b.mh>(solid?0:2.5))&&!(solid&&C.type(o.b).solid)&&K.inP(o.p,x,z))return o;return null;};
/* a bejárat fala: az utcára néz, elég hosszú, és nem takarja szomszéd */
const LONG=/^garage$/; // garázssor: a kapuk a hosszú oldalon vannak
/* ha a térképből tudjuk, melyik falon van a bejárat (b.e pontjai), akkor csak azok a falak jöhetnek szóba */
const doorWall=(q,e)=>e.some(c=>{const x=c[0]-q.o[0],z=c[1]-q.o[2],t=x*q.d[0]+z*q.d[1];return t>-.3&&t<q.L+.3&&Math.abs(x*q.n[0]+z*q.n[1])<.8;});
function front(p,k,o,known=o.b.e){const f=p.map((_,i)=>K.frame(p,i)),mx=Math.max(...f.map(q=>q.L)),on=known&&f.map(q=>q.L>1.2&&doorWall(q,known)&&!at(q.o[0]+q.d[0]*q.L/2+q.n[0]*.8,q.o[2]+q.d[1]*q.L/2+q.n[1]*.8,o));if(on&&!on.includes(true))return front(p,k,o,null);let best=0,bs=1e9;f.forEach((q,i)=>{if(on?!on[i]:q.L<Math.min(mx,Math.max(2.4,mx*(LONG.test(k)?.72:.3))))return;const x=q.o[0]+q.d[0]*q.L/2,z=q.o[2]+q.d[1]*q.L/2;let d=60;
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(const r of C.road.get((Math.floor(x/30)+a)*100003+Math.floor(z/30)+b)||[]){const dx=r[0]-x,dz=r[1]-z,l=Math.hypot(dx,dz)||1,c=(dx*q.n[0]+dz*q.n[1])/l;if(c>.35)d=Math.min(d,l+(1-c)*14);}
  if(C.asphalt(x+q.n[0]*.7,z+q.n[1]*.7,.6))d+=120;for(const t of [.8,3])if(at(x+q.n[0]*t,z+q.n[1]*t,o))d+=t<1?200:40;const s=d-Math.min(q.L,k==='church'?0:16)*.6+(k==='church'&&q.L>16?15:0);if(s<bs){bs=s;best=i;}});return best;}
/* egy ház leírása a háttérszálnak, egyszer számolva */
function job(o){if(o.j)return o.j;const b=o.b,q=K.clean(o.p),solid=C.type(b).solid,up=b.mh>0;let k=solid?'solid':b.base?'base':b.awn?'awn':up||b.part?'part':K.typeFor(b);if(!K.T[k])k='plain';const F=front(q,k,o),f=K.frame(q,F),mx=f.o[0]+f.d[0]*f.L/2,mz=f.o[2]+f.d[1]*f.L/2;
 let y=o.gy;if(up)y=o.gy+b.mh;else if(o.gy-o.lo>.25)y=Math.min(o.gy,Math.max(o.lo,C.terr(mx+f.n[0]*.8,mz+f.n[1]*.8)+.08));let h=Math.max(up?.3:solid?.3:2.2,o.gy+b.h-y);
 let room=9;if(!solid)for(const t of [.2,.5,.8])for(let d=.25;d<room;d+=.35){const x=f.o[0]+f.d[0]*f.L*t+f.n[0]*d,z=f.o[2]+f.d[1]*f.L*t+f.n[1]*d;if(C.asphalt(x,z,.2)||at(x,z,o)){room=Math.max(0,d-.3);break;}}
 let fuel=false;if(k==='fuel'&&!b.cn&&(b.fs||'FUEL')==='FUEL'){fuel=true;for(let u=-9;u<=12&&fuel;u+=1.5)for(let v=3;v<=15;v+=1.5){const x=mx+f.d[0]*u+f.n[0]*v,z=mz+f.d[1]*u+f.n[1]*v;if(at(x,z,o)||(Math.abs(v-9.5)<1.3||u>9&&v>12)&&C.asphalt(x,z,.8)){fuel=false;break;}}}
 const open=b.base?q.map((_,i)=>{const e=K.frame(q,i);let n=0;for(const t of [.25,.5,.75])if(C.asphalt(e.o[0]+e.d[0]*e.L*t+e.n[0]*.7,e.o[2]+e.d[1]*e.L*t+e.n[1]*.7,.6))n++;return n>0;}):null,cols=[];
 // az út fölé nyúló rész oszlopai: ahol nincs alatta földszint és nem az úton állnak
 if(b.over)q.forEach((_,i)=>{const e=K.frame(q,i),n=Math.max(1,Math.round(e.L/6));for(let s=0;s<n;s++){const t=Math.min(e.L-.5,.5+s*e.L/n),x=e.o[0]+e.d[0]*t-e.n[0]*.5,z=e.o[2]+e.d[1]*t-e.n[1]*.5;if(K.inP(q,x,z)&&!C.asphalt(x,z,.6)&&!at(x,z,o))cols.push([x,z,C.terr(x,z)-y-.3]);}});
 // önálló féltető oszlopai: a saroktól indulva, ritkásan, sosem úton, sosem házban; ha egy sarok nem jó, a legközelebbi jó hely kapja
 if(b.awn){const a=K.area(q),w=Math.sqrt(a),ins=Math.min(1.3,w*.16),D=Math.max(1.6,Math.min(7.5,w*.5)),put=(x,z)=>{if(K.inP(q,x,z)&&!C.asphalt(x,z,.35)&&!at(x,z,o)&&cols.every(c=>Math.hypot(c[0]-x,c[1]-z)>=D))cols.push([x,z,C.terr(x,z)-y-.3,w<8?.07:.17]);},E=q.map((_,i)=>K.frame(q,i));
  for(const s of [0,1])for(const e of E)for(let u=ins;u<=(s?e.L-ins:ins+.01);u+=.75)put(e.o[0]+e.d[0]*u-e.n[0]*ins,e.o[2]+e.d[1]*u-e.n[1]*ins);
  if(w>14)for(let x=o.x0+4;x<o.x1;x+=3)for(let z=o.z0+4;z<o.z1;z+=3)if(E.every(e=>(x-e.o[0])*e.n[0]+(z-e.o[2])*e.n[1]<-5||(x-e.o[0])*e.d[0]+(z-e.o[2])*e.d[1]<0||(x-e.o[0])*e.d[0]+(z-e.o[2])*e.d[1]>e.L))put(x,z);}
 // benzinkút teteje: kútszigetek sorban, a hosszabbik oldallal párhuzamosan; abból az eltolásból, ahová a legtöbb fér, úton és oszlopon sosem
 let pumps=null;if(b.awn&&b.pump){const e=q.map((_,i)=>K.frame(q,i)).reduce((a,c)=>c.L>a.L?c:a),V=q.map(p=>-(p[0]-e.o[0])*e.n[0]-(p[1]-e.o[2])*e.n[1]),U=q.map(p=>(p[0]-e.o[0])*e.d[0]+(p[1]-e.o[2])*e.d[1]),u0=Math.min(...U)+3.2,u1=Math.max(...U)-3.2,v0=Math.min(...V)+1.6,v1=Math.max(...V)-1.6;let best=[],bs=1e9;
  for(let a=0;a<8.5;a+=1.4)for(let c=0;c<7;c+=.7){const l=[];for(let u=u0+a;u<=u1+.01;u+=8.5)for(let v=v0+c;v<=v1+.01&&l.length<8;v+=7){const X=t=>[e.o[0]+e.d[0]*(u+t)-e.n[0]*v,e.o[2]+e.d[1]*(u+t)-e.n[1]*v];if([-2.4,0,2.4].every(t=>{const [x,z]=X(t);return K.inP(q,x,z)&&!C.asphalt(x,z,1)&&!at(x,z,o);})){const [x,z]=X(0);l.push([x,z,C.terr(x,z)-y+.03,e.d,e.n]);}}
   if(!l.length)continue;const m=K.mid(q),s=Math.hypot(l.reduce((t,p)=>t+p[0],0)/l.length-m[0],l.reduce((t,p)=>t+p[1],0)/l.length-m[1]);if(l.length>best.length||l.length===best.length&&s<bs){best=l;bs=s;}}
  if(best.length){pumps=best;for(let i=cols.length-1;i>=0;i--)if(best.some(p=>Math.abs((cols[i][0]-p[0])*p[3][0]+(cols[i][1]-p[1])*p[3][1])<3&&Math.abs((cols[i][0]-p[0])*p[4][0]+(cols[i][1]-p[1])*p[4][1])<1.6))cols[i]=null;for(let i=cols.length-1;i>=0;i--)if(!cols[i])cols.splice(i,1);
   for(const p of best)if(cols.length<2||cols.every(c=>Math.hypot(c[0]-p[0],c[1]-p[1])>6))cols.push([p[0],p[1],p[2],.24]);}}
 const nb=q.map((_,i)=>{const e=K.frame(q,i),A=[],D=[],R=[];for(let s=1.25;s<e.L+2.5;s+=2.5){const t=Math.min(s,Math.max(.3,e.L-.3)),x=e.o[0]+e.d[0]*t,z=e.o[2]+e.d[1]*t,c=at(x+e.n[0]*.4,z+e.n[1]*.4,o)||at(x+e.n[0]*1.9,z+e.n[1]*1.9,o);D.push(c?c.gy+c.b.h-y:-99);R.push(C.asphalt(x+e.n[0]*1.6,z+e.n[1]*1.6,.5)?2:C.asphalt(x+e.n[0]*3.6,z+e.n[1]*3.6,.8)?1:0);}for(let s=.25;s<e.L+.25;s+=.5){const t=Math.min(s,e.L-.05),a=at(e.o[0]+e.d[0]*t+e.n[0]*.3,e.o[2]+e.d[1]*t+e.n[1]*.3,o,1);A.push(a?a.gy+a.b.h-y:-99);}const G=[];for(let s=.5;s<e.L+1;s+=1)G.push(C.terr(e.o[0]+e.d[0]*Math.min(s,e.L)+e.n[0]*.4,e.o[2]+e.d[1]*Math.min(s,e.L)+e.n[1]*.4)-y);return [A,D,R,G];});
 return o.j={k,h,F,room,fuel,fs:b.fs,pumps,nb,q,y,skirt:up?0:y-o.lo+.5,under:up,open,cols,ty:b.ty,rh:b.rh,rs:b.rs,id:b.id,c:K.mid(q)};}
function signs(){if(C.sg)return C.sg;C.sg=new Map();for(const s of C.signs()||[]){const k=Math.floor(s[3]/20)*100003+Math.floor(s[4]/20);(C.sg.get(k)||C.sg.set(k,[]).get(k)).push([s[3],s[4],s[5]]);}return C.sg;}
function pack(q){const cx=(q.x0+q.x1)/2,cz=(q.z0+q.z1)/2,cy=q.y,sg=signs();return {cx,cy,cz,list:q.os.map(o=>{const j=job(o),[mx,mz]=j.c,s=[];for(let i=Math.floor((o.x0-1)/20);i<=Math.floor((o.x1+1)/20);i++)for(let k=Math.floor((o.z0-1)/20);k<=Math.floor((o.z1+1)/20);k++)for(const t of sg.get(i*100003+k)||[])s.push([t[0]-mx,t[1]-mz,t[2]]);
  return {det:S.det,cr:o.cr,cj:o.cj,k:j.k,h:j.h,F:j.F,room:j.room,fuel:j.fuel,fs:j.fs,pumps:j.pumps&&j.pumps.map(v=>[v[0]-mx,v[1]-mz,v[2],v[3],v[4]]),nb:j.nb,skirt:j.skirt,under:j.under,open:j.open,cols:j.cols.map(v=>[v[0]-mx,v[1]-mz,v[2],v[3]]),ty:j.ty,rh:j.rh,rs:j.rs,p:j.q.map(v=>[v[0]-mx,v[1]-mz]),x:mx-cx,y:j.y-cy,z:mz-cz,sg:s};})};}
/* --- háttérszál; ha a böngésző nem engedi, a fő szál dolgozik kis adagokban --- */
function threads(){const n=Math.max(1,Math.min(3,(navigator.hardwareConcurrency||4)-2));try{const u=URL.createObjectURL(new Blob(['const K=('+CORE+')();onmessage=e=>{const d=e.data,t=performance.now(),r=K.build(d.list,d.L);r.id=d.id;r.ms=performance.now()-t;postMessage(r,[r.p.buffer,r.n.buffer,r.c.buffer,r.i.buffer]);};'],{type:'text/javascript'}));
  for(let i=0;i<n;i++){const w=new Worker(u);w.n=0;w.onmessage=e=>{w.n--;done.push(e.data);};w.onerror=()=>{for(const x of pool)x.terminate();pool=[];for(const j of wait.values())j.q.pend[j.L]=0;wait.clear();busy=0;};pool.push(w);}}catch(e){pool=[];}}
const done=[];
function ask(q,L){if(q.pend[L]||q.m[L])return false;const J=pack(q),id=++seq;q.pend[L]=id;wait.set(id,{q,L,J});busy++;const w=pool.length?pool.reduce((a,b)=>b.n<a.n?b:a):null;if(w){w.n++;w.postMessage({id,L,list:J.list});}else{const t=performance.now(),r=K.build(J.list,L);r.id=id;r.ms=performance.now()-t;done.push(r);}return true;}
function take(r){const j=wait.get(r.id);if(!j)return;wait.delete(r.id);busy--;const {q,L,J}=j;if(j.old)return;q.pend[L]=0;S.stats.built++;S.stats.ms+=r.ms;S.stats.err+=r.err;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(r.p,4,true));g.setAttribute('normal',new THREE.BufferAttribute(r.n,4,true));g.setAttribute('house',new THREE.BufferAttribute(r.c,4,true));g.setIndex(new THREE.BufferAttribute(r.i,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),r.r/r.s);
 const free=a=>{a.onUpload(function(){this.array=null;});};for(const n of ['position','normal','house'])free(g.attributes[n]);
 const o=new THREE.Mesh(g,mats.near);o.position.set(J.cx,J.cy,J.cz);o.scale.setScalar(r.s);o.updateMatrix();o.matrixAutoUpdate=false;o.castShadow=L===2;o.receiveShadow=true;o.visible=false;o.userData.noInk=o.userData.onTerr=true;S.stats.tris[L]+=r.i.length/3;C.scene.add(o);q.m[L]=o;}
function drop(q,L){const o=q.m[L];if(!o)return;C.scene.remove(o);o.geometry.dispose();q.m[L]=null;}
function ready(){if(mats)return;const m=S.blocks.values().next().value;if(!m){mats={};return;}const near=painted(m.material.clone()),far=near;near.color.setRGB(TINT,TINT,TINT);
 const shade=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});mats={near,far,shade};for(const c of S.cells){c.o=S.blocks.get(c.key);if(c.o){c.color=c.o.material;c.o.material=far;}}threads();S.on=true;}
/* gyűrűk a grafikai fokozat szerint: [közeli, középső, távoli] méterben. A távoli gyűrű a köd mélyéig ér, így a sima tömb cseréje nem látszik */
const rings=()=>{const f=C.gfx().far;return f>=430?[40,130,390]:f>=300?[32,100,270]:f>=220?[20,70,200]:[0,40,130];};
const dist=(q,p)=>Math.hypot(Math.max(q.x0-p.x,0,p.x-q.x1),Math.max(q.z0-p.z,0,p.z-q.z1),Math.max(0,p.y-q.y-14));
const AHEAD=3,at_={x:0,y:0,z:0},vel={x:0,z:0},next={x:0,y:0,z:0};let tick=0,seen=0,need=[];
/* p: az éppen rajzoló kamera helye; dir: merre néz (x,z). Az számít, ami a kamerához, vagy ahhoz a helyhez közel van, ahol 3 másodperc múlva lesz */
function update(p,dir,force){if(!C)return;ready();if(!S.on)return;const t0=performance.now();if(C.dark){PAL_U.uNight.value=Math.max(0,Math.min(1,C.dark()*1.3));const h=C.hour();PAL_U.uChance.value=h>12?.52-.34*Math.max(0,Math.min(1,(h-21)/3)):h<5?.14:.3;} // éjfél után kevesebb ablak világít
 const dt=(t0-seen)/1000,dx=p.x-at_.x,dz=p.z-at_.z;seen=t0;
 if(dt>1||Math.hypot(dx,dz)>40)vel.x=vel.z=0;else if(dt>0){const k=Math.min(1,dt*3);vel.x+=(dx/dt-vel.x)*k;vel.z+=(dz/dt-vel.z)*k;} // ugrás után nincs lendület
 at_.x=p.x;at_.y=p.y;at_.z=p.z;
 while(done.length){take(done.shift());if(performance.now()-t0>(S.load?14:3))break;}
 if(S.load?!need.length||++tick%8===1:force||tick++%6===0)plan(dir);
 const room=(pool.length||.5)*(S.load&&pool.length?8:2);while(need.length&&busy<room){const [,q,L]=need.shift();ask(q,L);if(performance.now()-t0>(S.load?20:4))break;}
 S.need=need.length;}
function plan(dir){const R=rings(),p=at_,l=Math.hypot(vel.x,vel.z),k=AHEAD*Math.min(1,R[2]*.4/(l*AHEAD||1));next.x=p.x+vel.x*k;next.y=p.y;next.z=p.z+vel.z*k;
 const reach=q=>Math.min(dist(q,p),l>1?dist(q,next):1e9);
 const front=q=>{if(!dir)return 1;const x=(q.x0+q.x1)/2-p.x,z=(q.z0+q.z1)/2-p.z,d=Math.hypot(x,z);return d<30?.5:1.3-.8*(x*dir.x+z*dir.z)/d;}; // amerre a kamera néz, az előbb készül el
 need=[];
 for(const c of S.cells){const d=reach(c),was=c.near;c.near=S.mode==='white'&&d<R[2]*(was?1.12:1);
  if(!c.near){if(was||c.near!==was)for(const q of c.kids)for(let L=0;L<3;L++)if(q.m[L])q.m[L].visible=false;if(c.o)c.o.visible=true;if(d>R[2]*1.4)for(const q of c.kids)for(let L=0;L<3;L++)drop(q,L);continue;}
  let all=true;const f=front(c);for(const q of c.kids){const e=reach(q),w=q.want;q.want=e<R[0]*(w===0?1.25:1)?0:e<R[1]*(w<=1?1.15:1)?1:2;if(!q.m[2]){all=false;if(!q.pend[2])need.push([e*f*.5,q,2]);}if(q.want<2&&!q.m[q.want]&&!q.pend[q.want])need.push([e*f+(q.want?0:12),q,q.want]);}
  if(c.o)c.o.visible=!all;
  for(const q of c.kids){const s=q.m[q.want]?q.want:[2,1,0].find(L=>q.m[L]);for(let L=0;L<2;L++)if(q.m[L]){q.m[L].visible=all&&L===s;if(L!==q.want&&q.m[q.want])drop(q,L);}
   const f=q.m[2];if(f){f.visible=all;f.material=s===2?mats.near:mats.shade;}}}
 need.sort((a,b)=>a[0]-b[0]);}
/* betöltéskor: a kezdőhely környéke kész, mire indul a játék */
function* warm(p,dir,most=9000){const t=performance.now();S.load=true;tick=0;do{update(p,dir,true);const n=(S.need||0)+busy;S.top=Math.max(S.top||1,n);yield Math.min(.99,1-n/S.top);if(!n)break;}while(performance.now()-t<most);S.load=false;S.warm=performance.now()-t;}
/* K nézet: színes típustömbök */
function view(colour){S.mode=colour?'colour':'white';if(!S.on)return;for(const c of S.cells){if(c.o)c.o.material=colour?c.color:mats.far;c.near=undefined;for(const q of c.kids)for(const m of q.m)if(m)m.visible=false;if(c.o)c.o.visible=true;}tick=0;}
return {mark,paint,PALETTES,block,init,update,warm,view,S,K};
})();
