/**
 * A folder as a table (docs/tech/knowledge.md, "Format"): the documents directly in a folder, or at a space's root,
 * one row each with the properties their front matter gives (`@dsh-teamwork/shared/knowledge-properties`). It
 * filters by words, status and tag and sorts by any column; nothing it shows is stored apart from the documents, so
 * editing a property is editing its document. The host fetches the rows
 * (`GET /teams/{id}/knowledge/spaces/{spaceId}/documents`) and links a title to its document.
 */
import { type ReactNode } from 'react';
import { type Properties } from '../../shared/src/knowledge-properties';
import { type Member } from './properties';
/** One document of the folder, as the server lists it. */
export interface TableRow {
    id: string;
    title: string;
    frontMatter: string;
    updatedAt: string;
}
export type TableColumn = 'title' | 'owner' | 'status' | 'tags' | 'updated';
/** A row with what its front matter says, and its owner as the team names them. */
export interface ReadRow {
    row: TableRow;
    properties: Properties;
    owner: string;
}
export interface TableQuery {
    words: string;
    status: string;
    tag: string;
    sort: {
        by: TableColumn;
        down: boolean;
    };
}
/** Every row read (`ReadRow`), in the server's order. */
export declare function readRows(rows: readonly TableRow[], members: readonly Member[]): ReadRow[];
/** The rows a query keeps, in its order; a row with nothing in the sorted column comes last either way. */
export declare function queryRows(rows: readonly ReadRow[], { words, status, tag, sort }: TableQuery): ReadRow[];
export declare function KnowledgeTable({ heading, rows, members, error, link }: {
    /** Where the folder is: its space and its path. */
    heading: string;
    /** The folder's documents, or undefined while they load. */
    rows: readonly TableRow[] | undefined;
    members: readonly Member[];
    /** Why the rows could not be had, in the host's words. */
    error?: ReactNode;
    /** A title as a link to its document, in the host's way of leading there. */
    link: (id: string, children: ReactNode, className: string) => ReactNode;
}): import("react").JSX.Element;
