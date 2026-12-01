"use client";
import Link from "next/link";
import styles from "./student-ui.module.css";

export default function GroupMembers({ members }: { members: { id: number; name: string; isLeader?: boolean; isSelf?: boolean }[] }) {
    const initials = (name: string) => name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(word => Array.from(word)[0]).join("").toLocaleUpperCase();
    return <div className={styles.memberSection}>
        <ul className={styles.members} aria-label={`${members.length} ${members.length === 1 ? "Member" : "Members"}`}>
            {members.map(member => <li key={member.id}>
                <span className={styles.memberAvatar} aria-hidden="true">{initials(member.name)}</span>
                <div className={styles.memberDetails}>
                    <span className={styles.memberName}>{member.name}</span>
                    {(member.isSelf || member.isLeader) && <span className={styles.memberRoles}>
                        {member.isSelf && <span className={styles.memberRole}>You</span>}
                        {member.isLeader && <span className={styles.memberRole}>Group Leader</span>}
                    </span>}
                </div>
            </li>)}
        </ul>
        <Link className="context-detail" href="/dashboard/student/group">View My Group <span aria-hidden="true">→</span></Link>
    </div>;
}
