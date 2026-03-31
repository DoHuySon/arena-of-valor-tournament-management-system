import {
    GridIcon,
    CalenderIcon,
    UserCircleIcon,
    //ListIcon,
    TableIcon,
    //PageIcon,
    PieChartIcon,
    BoxCubeIcon,
    //PlugInIcon,
} from "../icons";

export type NavItem = {
    name: string;
    icon: React.ReactNode;
    path?: string;
    subItems?: { name: string; path: string; pro?: boolean; new?: boolean }[];
};

export const roleBasedNav: Record<string, { main: NavItem[]; others: NavItem[] }> = {
    ADMIN: {
        main: [
            {
                icon: <GridIcon />,
                name: "Dashboard",
                subItems: [{ name: "Ecommerce", path: "/" }],
            },
            {
                icon: <UserCircleIcon />,
                name: "User Management",
                path: "/users",
            },
            {
                name: "Tables",
                icon: <TableIcon />,
                subItems: [{ name: "Basic Tables", path: "/basic-tables" }],
            },
        ],
        others: [
            {
                icon: <PieChartIcon />,
                name: "Charts",
                subItems: [
                    { name: "Line Chart", path: "/line-chart" },
                    { name: "Bar Chart", path: "/bar-chart" },
                ],
            },
        ],
    },

    PLAYER: {
        main: [
            {
                icon: <GridIcon />,
                name: "Dashboard",
                path: "/",
            },
            {
                icon: <CalenderIcon />,
                name: "Calendar",
                path: "/calendar",
            },
            {
                icon: <UserCircleIcon />,
                name: "Profile",
                path: "/profile",
            },
        ],
        others: [
            {
                icon: <BoxCubeIcon />,
                name: "UI Elements",
                subItems: [
                    { name: "Alerts", path: "/alerts" },
                    { name: "Avatar", path: "/avatars" },
                ],
            },
        ],
    },
};
