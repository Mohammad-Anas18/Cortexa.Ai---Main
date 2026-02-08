
import React from 'react';
import { Card } from "@/shared/components/ui/card";
import { format } from "date-fns";

interface Meeting {
    _id: string;
    title: string;
    startTime: string;
    endTime: string;
    status: string;
    organizer: { name: string; email: string };
}

interface CalendarViewProps {
    meetings: Meeting[];
    onSelectMeeting: (meeting: Meeting) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ meetings, onSelectMeeting }) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {meetings.map((meeting) => (
                <Card
                    key={meeting._id}
                    className="p-4 cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => onSelectMeeting(meeting)}
                >
                    <h3 className="font-semibold text-lg">{meeting.title}</h3>
                    <p className="text-sm text-muted-foreground">
                        {format(new Date(meeting.startTime), "PPP p")}
                    </p>
                    <div className="flex justify-between items-center mt-2">
                        <span className={`text-xs px-2 py-1 rounded-full ${meeting.status === 'upcoming' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                            }`}>
                            {meeting.status}
                        </span>
                        <span className="text-xs text-muted-foreground">
                            By {meeting.organizer.name}
                        </span>
                    </div>
                </Card>
            ))}
            {meetings.length === 0 && (
                <div className="col-span-full text-center text-muted-foreground py-8">
                    No meetings scheduled.
                </div>
            )}
        </div>
    );
};
