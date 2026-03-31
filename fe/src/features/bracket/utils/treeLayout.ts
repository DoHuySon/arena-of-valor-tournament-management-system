import type { Edge, Node } from 'reactflow';
import type { BracketTree, BracketTreeNode } from '../types';

type LayoutResult = {
    nodes: Node[];
    edges: Edge[];
};

type NodePosition = {
    x: number;
    y: number;
};

/**
 * Tính layout cho bracket tree (render từ phải qua trái)
 * Root node sẽ ở phía bên phải (x lớn nhất)
 * Các node con sẽ dần sang trái (x giảm dần)
 */
export function layoutBracketTree(
    tree: BracketTree,
    xStep: number = 400,
    minMatchSpacing: number = 200
): LayoutResult {
    if (!tree || !tree.root) {
        return { nodes: [], edges: [] };
    }

    const nodes: Node[] = [];
    const edges: Edge[] = [];
    const positions = new Map<number, NodePosition>();

    // Bước 1: Đếm số lượng node lá (leaf) để tính tổng chiều cao
    // Các node bye chiếm ít không gian hơn (0.5 unit thay vì 1 unit)
    function countLeaves(node: BracketTreeNode | undefined): number {
        if (!node || node.isBye) return 0;

        const leftChild = node.leftChild && !node.leftChild.isBye ? node.leftChild : undefined;
        const rightChild = node.rightChild && !node.rightChild.isBye ? node.rightChild : undefined;

        if (!leftChild && !rightChild) {
            return 1;
        }

        return countLeaves(leftChild) + countLeaves(rightChild);
    }

    const leafCount = countLeaves(tree.root);
    const totalHeight = Math.max(leafCount * minMatchSpacing, 800);

    // Bước 2: Duyệt đệ quy tree để tính vị trí y cho từng node
    let leafIndex = 0;

    function calculatePositions(
        node: BracketTreeNode | undefined,
        round: number
    ): number {
        if (!node || node.isBye) return 0;

        // Tính x: root có round cao nhất → x lớn nhất, các round thấp hơn → x nhỏ hơn
        // x = (round - 1) * xStep
        // Round 4 (root) → x = 3 * 400 = 1200 (phải)
        // Round 3 → x = 2 * 400 = 800
        // Round 2 → x = 1 * 400 = 400
        // Round 1 (lá) → x = 0 * 400 = 0 (trái)
        const x = (round - 1) * xStep;

        // Nếu là node lá (không có con), gán y theo thứ tự
        const leftChild = node.leftChild && !node.leftChild.isBye ? node.leftChild : undefined;
        const rightChild = node.rightChild && !node.rightChild.isBye ? node.rightChild : undefined;

        if (!leftChild && !rightChild) {
            const spacing = totalHeight / (leafCount + 1);

            const y = spacing * (leafIndex + 1);

            leafIndex += 1;

            positions.set(node.id, { x, y });
            return y;
        }

        // Đệ quy tính vị trí cho left và right child
        const leftY = leftChild ? calculatePositions(leftChild, round - 1) : 0;
        const rightY = rightChild ? calculatePositions(rightChild, round - 1) : 0;

        // Node hiện tại nằm giữa 2 node con
        // Nếu chỉ có 1 con, đặt node cha ở vị trí con đó
        let y: number;

        if (!leftChild && rightChild) {
            y = rightY;
        } else if (leftChild && !rightChild) {
            y = leftY;
        } else {
            y = (leftY + rightY) / 2;
        }

        positions.set(node.id, { x, y });
        return y;
    }

    // Bắt đầu từ root với roundNumber cao nhất
    calculatePositions(tree.root, tree.root.roundNumber);

    // Bước 3: Tạo nodes và edges từ positions
    function createNodesAndEdges(node: BracketTreeNode | undefined, parentId?: number) {
        if (!node || node.isBye) return;

        const pos = positions.get(node.id);
        if (!pos) return;

        // Tạo node - giữ nguyên data structure để tương thích với MatchNode
        nodes.push({
            id: String(node.id),
            type: 'match',
            position: { x: pos.x, y: pos.y },
            data: {
                match: node, // MatchNode component expect this structure
            },
        });

        // Tạo edges từ node con lên node cha
        if (parentId !== undefined) {
            edges.push({
                id: `${node.id}->${parentId}`,
                source: String(node.id),
                sourceHandle: 'output',
                target: String(parentId),
                targetHandle: 'input',
                type: 'step',
                style: { stroke: '#94a3b8', strokeWidth: 2 },
            });
        }

        // Đệ quy cho left và right child
        createNodesAndEdges(node.leftChild, node.id);
        createNodesAndEdges(node.rightChild, node.id);
    }

    createNodesAndEdges(tree.root);

    // Bước 4: Thêm pool node
    nodes.unshift({
        id: 'pool',
        type: 'pool',
        position: { x: -2000, y: 100 },
        data: { teams: [] }, // sẽ được fill bởi component
    });

    return { nodes, edges };
}

// hàm helper: tìm position cho một match cụ thể
export function findMatchPosition(
    nodes: Node[],
    matchId: number
): { x: number; y: number } | null {
    const node = nodes.find((n) => n.id === String(matchId));
    return node ? node.position : null;
}
