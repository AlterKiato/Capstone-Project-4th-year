"use client";
import Link from "next/link";
import styles from "./student-ui.module.css";

export default function GroupMembers({ members }: { members: { id: number; name: string; isLeader?: boolean; isSelf?: boolean }[] }) {
    const preview = members.slice(0, 8);
    const initials = (name: string) => name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(word => Array.from(word)[0]).join("").toLocaleUpperCase();
    return <div className={styles.memberSection}>
        <ul className={styles.members} aria-label={`${members.length} ${members.length === 1 ? "Member" : "Members"}`}>
            {preview.map(member => <li key={member.id}>
                <span className={styles.memberAvatar} aria-hidden="true">{initials(member.name)}</span>
                <span className={styles.memberName}>{member.name}</span>
                {(member.isSelf || member.isLeader) && <span className={styles.memberRoles}>
                    {member.isSelf && <span className={styles.memberRole}>You</span>}
                    {member.isLeader && <span className={styles.memberRole}>Group Leader</span>}
                </span>}
            </li>)}
        </ul>
        {members.length > preview.length && <p className="form-help">{members.length - preview.length} more members</p>}
        <Link className="context-detail" href="/dashboard/student/group">View My Group <span aria-hidden="true">→</span></Link>
    </div>;
}
