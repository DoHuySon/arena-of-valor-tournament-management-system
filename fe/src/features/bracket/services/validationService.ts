
import { BracketTree, BracketTreeNode, ValidationResult, BracketConfig, Team } from '../types';

const isLeafMatch = (node: BracketTreeNode): boolean =>
    !node.leftChild && !node.rightChild;

const areChildMatchesFinished = (node: BracketTreeNode): boolean => {
    const leftFinished = node.leftChild ? node.leftChild.state === 'finished' : true;
    const rightFinished = node.rightChild ? node.rightChild.state === 'finished' : true;
    return leftFinished && rightFinished;
};

const buildSeedLookup = (config?: BracketConfig) => {
    const identifiers = new Map<string, number>();
    if (!config) return identifiers;

    config.seedTeams.forEach((seedTeam) => {
        const idVariants = [
            seedTeam.id.toString(),
            `t${seedTeam.id}`,
            `T${seedTeam.id}`,
            seedTeam.name,
        ];

        idVariants.forEach((variant) => {
            identifiers.set(variant.trim().toLowerCase(), seedTeam.seedNumber);
        });
    });

    return identifiers;
};

const isSeedTeam = (team: Team | null, seedLookup: Map<string, number>): boolean => {
    if (!team) return false;
    const candidates = new Set<string>();
    candidates.add(String(team.id).toLowerCase());
    candidates.add(team.name.toLowerCase());

    const idDigits = String(team.id).replace(/[^0-9]/g, '');
    if (idDigits) {
        candidates.add(idDigits);
        candidates.add(`t${idDigits}`);
    }

    for (const key of candidates) {
        if (seedLookup.has(key)) return true;
    }

    return false;
};

const findSeedInfo = (
    team: Team | null,
    config?: BracketConfig
) => {
    if (!team || !config) return undefined;

    const keyCandidates = [
        String(team.id).toLowerCase(),
        team.name.toLowerCase(),
        String(team.id).replace(/[^0-9]/g, ''),
        `t${String(team.id).replace(/[^0-9]/g, '')}`,
    ].filter(Boolean) as string[];

    const seedEntry = config.seedTeams.find((seedTeam) => {
        const variants = [
            seedTeam.id.toString().toLowerCase(),
            `t${seedTeam.id}`.toLowerCase(),
            seedTeam.name.toLowerCase(),
        ];
        return variants.some((variant) => keyCandidates.includes(variant));
    });

    return seedEntry;
};

export function validateMatchNode(
    node: BracketTreeNode,
    tree: BracketTree,
    config?: BracketConfig,
    tournamentStatus?: string | null
): ValidationResult {
    void tree;
    const result: ValidationResult = {};

    const isLeaf = isLeafMatch(node);
    const hasTeamA = !!node.teamA;
    const hasTeamB = !!node.teamB;
    const hasOnlyOneTeam = (hasTeamA && !hasTeamB) || (!hasTeamA && hasTeamB);

    // Validation cho match có children isBye
    if (!isLeaf && (node.state === 'pending' || node.state === 'waiting')) {
        const leftChildIsBye = !!node.leftChild?.isBye;
        const rightChildIsBye = !!node.rightChild?.isBye;

        // Trường hợp 1: Cả 2 children đều isBye → cần check cả 2 team đều phải có
        if (leftChildIsBye && rightChildIsBye) {
            if (!hasTeamA || !hasTeamB) {
                result.error = `Trận ${node.id}: Cả 2 match con đều là bye, cần có đủ 2 đội`;
                return result;
            }
        }
        // Trường hợp 2: 1 child isBye, 1 child không isBye
        else if (leftChildIsBye && !rightChildIsBye) {
            // Child isBye ở leftChild → check teamA phải có
            if (!hasTeamA) {
                result.error = `Trận ${node.id}: Match con trái là bye, cần có đội ở vị trí A`;
                return result;
            }
        }
        else if (!leftChildIsBye && rightChildIsBye) {
            // Child isBye ở rightChild → check teamB phải có
            if (!hasTeamB) {
                result.error = `Trận ${node.id}: Match con phải là bye, cần có đội ở vị trí B`;
                return result;
            }
        }
    }

    if (hasOnlyOneTeam) {
        if (isLeaf) {
            result.error = `Trận ${node.id}: Match không thể diễn ra với chỉ 1 đội`;
            return result;
        }

        // Match có con: nếu đang waiting thì OK (đang đợi con)
        // Nếu đã pending (có ít nhất 1 team từ con) nhưng vẫn thiếu team → error
        if (node.state === 'pending' && areChildMatchesFinished(node)) {
            result.error = `Trận ${node.id}: Trận con đã hoàn thành nhưng vẫn thiếu đội`;
            return result;
        }
    }

    if (!hasTeamA && !hasTeamB && isLeaf) {
        result.error = `Trận ${node.id}: Match không có đội nào`;
        return result;
    }

    if (hasTeamA && hasTeamB && node.teamA!.id === node.teamB!.id) {
        result.error = `Trận ${node.id}: Hai đội giống nhau`;
        return result;
    }

    // Validation cho tournament running phase: score validation
    if (tournamentStatus === 'ONGOING') {
        // Kiểm tra score phải >= 0 và là số nguyên
        if (node.teamA && node.teamA.score !== undefined) {
            if (node.teamA.score < 0 || !Number.isInteger(node.teamA.score)) {
                result.error = `Trận ${node.id}: Điểm của đội A không hợp lệ (phải >= 0 và là số nguyên)`;
                return result;
            }
        }

        if (node.teamB && node.teamB.score !== undefined) {
            if (node.teamB.score < 0 || !Number.isInteger(node.teamB.score)) {
                result.error = `Trận ${node.id}: Điểm của đội B không hợp lệ (phải >= 0 và là số nguyên)`;
                return result;
            }
        }
    }

    if (!config) return result;

    const seedLookup = buildSeedLookup(config);

    if (config.preferByeForSeededTeams && config.seedTeams.length > 0) {
        if (node.roundNumber === 1) {
            const teamASeeded = isSeedTeam(node.teamA, seedLookup);
            const teamBSeeded = isSeedTeam(node.teamB, seedLookup);
            if (teamASeeded || teamBSeeded) {
                result.warning = `Trận ${node.id}: Đội hạt giống phải đấu vòng đầu (vi phạm rule ưu tiên bye)`;
            }
        }
    }

    if (config.seedingMethod === 'TOP_SEED_VS_BOTTOM_SEED' && node.teamA && node.teamB) {
        const teamASeed = findSeedInfo(node.teamA, config);
        const teamBSeed = findSeedInfo(node.teamB, config);

        if (teamASeed && teamBSeed) {
            const maxSeed = Math.max(teamASeed.seedNumber, teamBSeed.seedNumber);
            const minSeed = Math.min(teamASeed.seedNumber, teamBSeed.seedNumber);
            const half = Math.ceil(config.seedTeams.length / 2);

            if (minSeed <= half && maxSeed <= half) {
                result.warning = `Trận ${node.id}: Ghép seed cao với seed cao (vi phạm rule Top vs Bottom)`;
            }
        }
    }

    return result;
}

export function validateBracketTree(
    tree: BracketTree,
    config?: BracketConfig,
    tournamentStatus?: string | null
): Map<number, ValidationResult> {
    const results = new Map<number, ValidationResult>();

    const traverse = (node?: BracketTreeNode) => {
        if (!node) return;

        // Skip validation cho match isBye
        if (node.isBye) {
            traverse(node.leftChild);
            traverse(node.rightChild);
            return;
        }

        const validation = validateMatchNode(node, tree, config, tournamentStatus);
        if (validation.error || validation.warning) {
            results.set(node.id, validation);
        }

        traverse(node.leftChild);
        traverse(node.rightChild);
    };

    traverse(tree.root);
    return results;
}

export function validateNoDuplicateTeamsInRound(
    tree: BracketTree,
    tournamentStatus?: string | null
): Map<string, string> {
    const errors = new Map<string, string>();

    // Disable validation khi tournament đang diễn ra (teams không còn unique)
    if (tournamentStatus === 'ONGOING') {
        return errors;
    }

    const roundTeams = new Map<number, Set<number | string>>();

    const traverse = (node?: BracketTreeNode) => {
        if (!node) return;

        if (!roundTeams.has(node.roundNumber)) {
            roundTeams.set(node.roundNumber, new Set());
        }

        const teamsInRound = roundTeams.get(node.roundNumber)!;

        [node.teamA, node.teamB].forEach((team) => {
            if (!team) return;

            const key: number | string = team.id ?? team.name;
            if (teamsInRound.has(key)) {
                errors.set(
                    node.id.toString(),
                    `Đội "${team.name}" xuất hiện nhiều lần trong vòng ${node.roundNumber}`
                );
            } else {
                teamsInRound.add(key);
            }
        });

        traverse(node.leftChild);
        traverse(node.rightChild);
    };

    traverse(tree.root);
    return errors;
}

export function summarizeValidation(
    validationResults: Map<string, ValidationResult>
): {
    errors: string[];
    warnings: string[];
} {
    const errors: string[] = [];
    const warnings: string[] = [];

    validationResults.forEach((result) => {
        if (result.error) {
            errors.push(result.error);
        }
        if (result.warning) {
            warnings.push(result.warning);
        }
    });

    return { errors, warnings };
}